import { prisma } from "./db";
import { sendSms } from "./sms";
import { faNum } from "./fa";
import { faFloat, parseAlertSettings, type InterpretationRule } from "./scoring";
import { APP_NAME } from "./constants";

/**
 * موتور هشدار — بخشش ۶.۳ و ۶.۴ PRD (فاز ۱: کامل‌شده با RCI و تنظیمات درمانگر)
 * اولویت پارامترها: تنظیمات درمانگر ← قانون مقیاس ← پیش‌فرض موتور.
 * هشدار «safety» هرگز قابل غیرفعال‌شدن نیست.
 */

export type EvalInput = {
  therapistId: string;
  therapistPhone: string;
  therapistSafetyMessage: string | null;
  therapistAlertSettings: unknown; // Therapist.alertSettings (JSON)
  clientPseudonym: string;
  clientId: string;
  assessmentId: string;
  instrumentCode: string;
  instrumentTitle: string;
  instrumentCategory: string; // depression/anxiety/alliance/satisfaction/…
  direction: string; // lower_better | higher_better
  rule: InterpretationRule | null;
  rawScore: number;
  prevRaw: number | null;
  firstRaw: number | null;
  completedCount: number; // شامل نوبت فعلی
  /** شاخص تغییر قابل‌اعتماد نسبت به نوبت قبل (اگر پارامترهای مقیاس موجود باشد) */
  rciValue: number | null;
  safetyResponses: { itemText: string; value: number; maxValue: number }[];
};

export type CreatedAlert = {
  type: string;
  severity: string;
  message: string;
};

export async function evaluateAlerts(input: EvalInput): Promise<{
  created: CreatedAlert[];
  safetyTriggered: boolean;
}> {
  const created: CreatedAlert[] = [];
  const settings = parseAlertSettings(input.therapistAlertSettings);
  const th = input.rule?.thresholds ?? {};
  const rciCutoff = settings.rciCutoff;

  /** آیا هشدار بازِ هم‌نوع برای همین مقیاس وجود دارد؟ (جلوگیری از اسپم) */
  async function hasOpen(type: string, instrumentCode: string): Promise<boolean> {
    const rows = await prisma.alert.findMany({
      where: { clientId: input.clientId, type, status: "open" },
      select: { meta: true },
    });
    return rows.some(
      (r) => ((r.meta as { instrument?: string } | null)?.instrument ?? "") === instrumentCode
    );
  }

  /** «افزایش علائم» معنادار — با RCI در دسترس ملاک RCI است؛ وگرنه آستانه ساده */
  function significantWorsening(): { hit: boolean; detail: string } {
    if (input.prevRaw === null) return { hit: false, detail: "" };
    const delta = input.rawScore - input.prevRaw;
    if (input.direction === "lower_better") {
      if (input.rciValue !== null) {
        if (input.rciValue >= rciCutoff)
          return { hit: true, detail: ` (RCI = ${faFloat(input.rciValue)} ≥ ${faFloat(rciCutoff)})` };
        return { hit: false, detail: "" };
      }
      const t = th.deterioration ?? 5;
      if (delta >= t) return { hit: true, detail: ` (+${faNum(delta)} ≥ ${faNum(t)})` };
      return { hit: false, detail: "" };
    }
    // higher_better: افتِ معنادار = بدتر شدن (مثلاً افت رفاه‌سنجی WHO-5)
    if (input.rciValue !== null) {
      if (input.rciValue <= -rciCutoff)
        return { hit: true, detail: ` (RCI = ${faFloat(input.rciValue)})` };
      return { hit: false, detail: "" };
    }
    const t = th.deterioration ?? 5;
    if (-delta >= t) return { hit: true, detail: ` (−${faNum(-delta)} ≥ ${faNum(t)})` };
    return { hit: false, detail: "" };
  }

  /** «بهبود معنادار» نسبت به نوبت اول — با RCI در دسترس ملاک RCI است */
  function significantImprovementSinceBaseline(): boolean {
    if (input.firstRaw === null) return false;
    const delta = input.rawScore - input.firstRaw;
    if (input.direction === "lower_better") return delta < 0 && (input.firstRaw - input.rawScore) >= (th.improvement ?? 5);
    return delta > 0 && (input.rawScore - input.firstRaw) >= (th.improvement ?? 5);
  }

  // ── ۱) هشدار ایمنی (critical) — پاسخ مثبت به آیتم پرچم‌دار (۶.۴)؛ غیرقابل غیرفعال‌شدن
  const safetyTriggered = input.safetyResponses.length > 0;
  if (safetyTriggered) {
    for (const sr of input.safetyResponses) {
      const msg = `پاسخ مثبت به آیتم ایمنی «${sr.itemText}» (نمره ${faNum(sr.value)} از ${faNum(sr.maxValue)})`;
      await prisma.alert.create({
        data: {
          clientId: input.clientId,
          assessmentId: input.assessmentId,
          type: "safety",
          severity: "critical",
          message: `${msg} — مقیاس ${input.instrumentTitle}`,
          meta: { instrument: input.instrumentCode, value: sr.value } as never,
        },
      });
      created.push({ type: "safety", severity: "critical", message: msg });
    }
    // اعلان فوری به درمانگر: پیامک + اعلان درون‌برنامه (رکورد Alert)
    await sendSms(
      input.therapistPhone,
      `${APP_NAME} — هشدار فوری: مراجع ${input.clientPseudonym} به آیتم ایمنی (پرخطر) پاسخ مثبت داد. لطفاً در اولین فرصت پرونده را بررسی کنید.`
    );
  }

  // ── ۲) بدتر شدن علائم (warning) — افزایش/افت معنادار نسبت به نوبت قبل (ملاک: RCI)
  const worsening = significantWorsening();
  if (
    !settings.disabledTypes.includes("deterioration") &&
    worsening.hit &&
    !(await hasOpen("deterioration", input.instrumentCode))
  ) {
    const delta = input.prevRaw !== null ? input.rawScore - input.prevRaw : 0;
    const dirWord = input.direction === "lower_better" ? "افزایش" : "افت";
    const msg = `${dirWord} ${faNum(Math.abs(delta))} نمره‌ای در ${input.instrumentTitle} نسبت به نوبت قبل (از ${faNum(input.prevRaw ?? 0)} به ${faNum(input.rawScore)})${worsening.detail}`;
    await prisma.alert.create({
      data: {
        clientId: input.clientId,
        assessmentId: input.assessmentId,
        type: "deterioration",
        severity: "warning",
        message: msg,
        meta: {
          instrument: input.instrumentCode,
          delta,
          prev: input.prevRaw,
          raw: input.rawScore,
          rci: input.rciValue,
        } as never,
      },
    });
    created.push({ type: "deterioration", severity: "warning", message: msg });
  }

  // ── ۳) ریسک ترک درمان (warning) — فقط برای سنجه‌های اتحاد/رضایت (افت ناگهانی یا زیر آستانه)
  const isAllianceMeasure =
    input.instrumentCategory === "alliance" || input.instrumentCategory === "satisfaction";
  if (
    !settings.disabledTypes.includes("dropout_risk") &&
    isAllianceMeasure &&
    input.direction === "higher_better"
  ) {
    const dropoutDrop = settings.dropoutDrop;
    const parts: string[] = [];
    if (input.prevRaw !== null && input.prevRaw - input.rawScore >= dropoutDrop) {
      const delta = input.prevRaw - input.rawScore;
      parts.push(
        `افت ${faNum(delta)} نمره‌ای در ${input.instrumentTitle} نسبت به نوبت قبل (از ${faNum(input.prevRaw)} به ${faNum(input.rawScore)})`
      );
    }
    if (th.dropoutBelow !== undefined && input.rawScore < th.dropoutBelow) {
      parts.push(
        `نمره ${input.instrumentTitle} (${faNum(input.rawScore)}) زیر آستانه اتحاد درمانی (${faNum(th.dropoutBelow)}) است`
      );
    }
    if (parts.length > 0 && !(await hasOpen("dropout_risk", input.instrumentCode))) {
      const msg = parts.join("؛ ");
      await prisma.alert.create({
        data: {
          clientId: input.clientId,
          assessmentId: input.assessmentId,
          type: "dropout_risk",
          severity: "warning",
          message: msg,
          meta: { instrument: input.instrumentCode, raw: input.rawScore } as never,
        },
      });
      created.push({ type: "dropout_risk", severity: "warning", message: msg });
    }
  }

  // ── ۴) نبود پیشرفت (warning) — پس از N نوبت سنجش (پیش‌فرض ۵؛ قابل‌تنظیم توسط درمانگر)
  // (برای مراجعِ در حال بدتر شدن یا دارای هشدار بدتر شدنِ باز، صادر نمی‌شود)
  const nSessions = settings.noProgressSessions;
  if (
    !settings.disabledTypes.includes("no_progress") &&
    input.direction === "lower_better" &&
    input.firstRaw !== null &&
    input.completedCount >= nSessions &&
    !significantImprovementSinceBaseline() &&
    !created.some((c) => c.type === "deterioration") &&
    !(await hasOpen("deterioration", input.instrumentCode)) &&
    !(await hasOpen("no_progress", input.instrumentCode))
  ) {
    const msg = `پس از ${faNum(input.completedCount)} نوبت سنجش ${input.instrumentTitle}، کاهش معناداری در علائم دیده نمی‌شود (نمره اول: ${faNum(input.firstRaw)}، نمره فعلی: ${faNum(input.rawScore)})`;
    await prisma.alert.create({
      data: {
        clientId: input.clientId,
        assessmentId: input.assessmentId,
        type: "no_progress",
        severity: "warning",
        message: msg,
        meta: { instrument: input.instrumentCode, count: input.completedCount } as never,
      },
    });
    created.push({ type: "no_progress", severity: "warning", message: msg });
  }

  return { created, safetyTriggered };
}
