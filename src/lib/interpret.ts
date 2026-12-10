import { faNum } from "./fa";
import { faFloat, type Band, type InterpretationRule } from "./scoring";

/**
 * پیش‌نویس تفسیر آزمون تخصصی — بخش ۴.۶ PRD (فاز ۱)
 * متن تولیدیِ خودکار برای صرفه‌جویی زمان درمانگر؛ صریحاً «تشخیص نیست».
 * پارامترهای تفسیر از قانون نسخه‌دار همان Instrument خوانده می‌شود.
 */

export type DraftItem = {
  order: number;
  textFa: string;
  value: number;
  maxValue: number;
  safetyFlag: boolean;
  reverseScored: boolean;
};

export function buildInterpretationDraft(input: {
  instrumentTitle: string;
  raw: number;
  maxScore: number;
  band: Band | null;
  change: number | null;
  rciValue: number | null;
  reliableChange: boolean;
  direction: string;
  items: DraftItem[];
}): string {
  const L: string[] = [];

  // ۱) وضعیت فعلی
  const bandLabel = input.band ? input.band.label : "بدون باند تعریف‌شده";
  L.push(
    `پیش‌نویس تفسیر — ${input.instrumentTitle}\n\n` +
      `۱) وضعیت فعلی: نمره خام ${faNum(input.raw)} از ${faNum(input.maxScore)}؛ باند شدت: ${bandLabel}.`
  );

  // ۲) روند
  if (input.change === null) {
    L.push("۲) روند: این نخستین نوبت سنجش است؛ نقطه مبنا برای پیگیری ثبت شد.");
  } else {
    const improving =
      input.direction === "lower_better" ? input.change < 0 : input.change > 0;
    const word = input.change === 0 ? "بدون تغییر" : improving ? "بهبود" : "افزایش علائم";
    let trend = `۲) روند نسبت به نوبت قبل: ${word} (${faNum(Math.abs(input.change))} نمره).`;
    if (input.rciValue !== null) {
      trend += input.reliableChange
        ? ` طبق شاخص تغییر قابل‌اعتماد (RCI = ${faFloat(input.rciValue)}؛ قطع ۱٫۹۶)، این تغییر از حد نوسان عادی ابزار فراتر رفته و «قابل‌اعتماد» است.`
        : ` طبق شاخص تغییر قابل‌اعتماد (RCI = ${faFloat(input.rciValue)})، این تغییر در محدوده نوسان عادی ابزار است و از نظر آماری معنادار تلقی نمی‌شود.`;
    } else {
      trend += " (برای این مقیاس پارامتر RCI ثبت نشده؛ ارزیابی تغییر با آستانه ساده انجام شد.)";
    }
    L.push(trend);
  }

  // ۳) پاسخ‌های برجسته
  const ratio = (it: DraftItem) => (it.maxValue > 0 ? it.value / it.maxValue : 0);
  const notable = input.items
    .filter(
      (it) =>
        (input.direction === "lower_better" ? ratio(it) >= 0.66 : ratio(it) <= 0.34) ||
        (it.safetyFlag && it.value > 0)
    )
    .sort((a, b) => (b.safetyFlag ? 1 : 0) - (a.safetyFlag ? 1 : 0))
    .slice(0, 4);
  if (notable.length > 0) {
    const parts = notable.map(
      (it) =>
        `«${it.textFa}» (نمره ${faNum(it.value)} از ${faNum(it.maxValue)}${it.safetyFlag ? " — آیتم ایمنی" : ""})`
    );
    L.push(
      `۳) پاسخ‌های برجسته: ${parts.join("؛ ")}.`
    );
  } else {
    L.push("۳) پاسخ‌های برجسته: مورد به‌طور خاص برجسته‌ای در پاسخ‌ها دیده نمی‌شود.");
  }

  // ۴) سرنخ گفت‌وگو
  L.push(
    `۴) پیشنهاد سرنخ گفت‌وگو: روند نمرات را با مراجع مرور کنید و در صورت تکرار الگو، پروتکل بالینی خود را پیگیری کنید.`
  );

  // سلب مسئولیت ثابت
  L.push(
    `\nاین متن پیش‌نویس خودکار برای صرفه‌جویی زمان درمانگر است و تشخیص نیست؛ تصمیم بالینی همیشه با درمانگر است. پیش از گفت‌وگو با مراجع بازبینی شود.`
  );

  return L.join("\n");
}

/** آیا برای این تکمیل باید پیش‌نویس تفسیر ساخته شود؟ (آزمون‌های تخصصی ۴.۶) */
export function shouldBuildDraft(instrumentType: string): boolean {
  return instrumentType === "clinician_test";
}

export type { InterpretationRule };
