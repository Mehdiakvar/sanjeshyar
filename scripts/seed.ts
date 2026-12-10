/**
 * Seed — مقیاس‌های MVP + درمانگر و مراجعان نمونه با روند واقعی
 * اجرای مجدد امن است: داده‌های درمانگر نمونه پاک و از نو ساخته می‌شود.
 */
import { prisma } from "../src/lib/db";
import { SEED_INSTRUMENTS } from "../src/lib/instruments-data";
import { encryptField, generatePseudonym, generateToken, sha256 } from "../src/lib/crypto";
import {
  computeRawScore,
  computeRci,
  getBand,
  parseInterpretationRule,
  parseScoringRule,
} from "../src/lib/scoring";
import { buildInterpretationDraft, shouldBuildDraft } from "../src/lib/interpret";
import { evaluateAlerts } from "../src/lib/alerts";
import { sendSms } from "../src/lib/sms";

const DAY = 24 * 3600 * 1000;
const ago = (d: number) => new Date(Date.now() - d * DAY);

const THERAPIST_PHONE = "09120000000";

async function seedInstruments() {
  const map = new Map<string, { id: string; itemIds: string[] }>();
  for (const si of SEED_INSTRUMENTS) {
    const existing = await prisma.instrument.findUnique({ where: { code: si.code } });
    if (existing) {
      await prisma.instrument.update({
        where: { id: existing.id },
        data: {
          titleFa: si.titleFa,
          introFa: si.introFa,
          category: si.category,
          direction: si.direction,
          estMinutes: si.estMinutes,
          scoringRule: si.scoringRule as never,
          interpretationRule: si.interpretationRule as never,
          licenseStatus: si.licenseStatus,
          licenseNotes: si.licenseNotes,
          active: si.active ?? true,
        },
      });
      const items = await prisma.instrumentItem.findMany({
        where: { instrumentId: existing.id },
        orderBy: { order: "asc" },
      });
      map.set(si.code, { id: existing.id, itemIds: items.map((i) => i.id) });
      continue;
    }
    const created = await prisma.instrument.create({
      data: {
        code: si.code,
        titleFa: si.titleFa,
        introFa: si.introFa,
        category: si.category,
        type: si.type,
        direction: si.direction,
        numItems: si.items.length,
        estMinutes: si.estMinutes,
        scoringRule: si.scoringRule as never,
        interpretationRule: si.interpretationRule as never,
        licenseStatus: si.licenseStatus,
        licenseNotes: si.licenseNotes,
        active: si.active ?? true,
        version: 1,
        ...(si.items.length > 0
          ? {
              items: {
                create: si.items.map((it) => ({
                  order: it.order,
                  textFa: it.textFa,
                  responseType: it.responseType,
                  optionsJson: it.options as never,
                  reverseScored: it.reverseScored ?? false,
                  safetyFlag: it.safetyFlag ?? false,
                })),
              },
            }
          : {}),
      },
      include: { items: { orderBy: { order: "asc" } } },
    });
    map.set(si.code, { id: created.id, itemIds: created.items.map((i) => i.id) });
  }
  return map;
}

type InstrMap = Map<string, { id: string; itemIds: string[] }>;

async function addClient(therapistId: string, name: string, phone: string, days: number, extra?: {
  dx?: string;
  tags?: string;
  status?: string;
  dob?: string;
  requireDobCheck?: boolean;
}) {
  return prisma.client.create({
    data: {
      therapistId,
      displayName: name,
      pseudonymCode: generatePseudonym(),
      phoneEncrypted: encryptField(phone),
      phoneLast4: phone.slice(-4),
      therapyStartDate: ago(days),
      primaryDx: extra?.dx ?? null,
      tags: extra?.tags ?? "",
      status: extra?.status ?? "active",
      dob: extra?.dob ?? null,
      requireDobCheck: extra?.requireDobCheck ?? false,
      createdAt: ago(days),
    },
  });
}

async function giveConsent(clientId: string, daysAgo: number) {
  await prisma.consent.create({
    data: {
      clientId,
      consentTextVersion: "consent-fa-1.0",
      acceptedAt: ago(daysAgo),
      ip: "185.10.20.30",
      userAgent: "Mozilla/5.0 (Linux; Android 13)",
    },
  });
}

/**
 * تکمیل یک نوبت سنجش با پاسخ‌های داده‌شده — از همان موتور نمره‌گذاری/هشدار واقعی
 */
async function completeFor(
  clientId: string,
  therapistPhone: string,
  code: string,
  instrMap: InstrMap,
  daysAgo: number,
  answers: number[],
  prevRaw: number | null,
  firstRaw: number | null,
  priorCount: number
) {
  const si = SEED_INSTRUMENTS.find((x) => x.code === code)!;
  const inst = instrMap.get(code)!;
  const completedAt = ago(daysAgo);

  const assessment = await prisma.assessment.create({
    data: {
      clientId,
      instrumentId: inst.id,
      assignedBy: "seed",
      bundleKey: null,
      status: "completed",
      accessTokenHash: sha256(generateToken()),
      tokenExpiresAt: new Date(completedAt.getTime() + 72 * 3600 * 1000),
      sentAt: new Date(completedAt.getTime() - 3600 * 1000),
      openedAt: new Date(completedAt.getTime() - 3000 * 1000),
      completedAt,
    },
  });

  const items = si.items;
  await prisma.response.createMany({
    data: answers.map((v, i) => ({ assessmentId: assessment.id, itemId: inst.itemIds[i]!, value: v })),
  });

  const rule = parseScoringRule(si.scoringRule);
  const valuesByOrder = new Map(items.map((it, i) => [it.order, answers[i]!]));
  const { raw } = computeRawScore(
    items.map((it) => ({ order: it.order, reverseScored: it.reverseScored ?? false })),
    valuesByOrder,
    rule
  );
  const interp = parseInterpretationRule(si.interpretationRule);
  const band = getBand(raw, interp);
  const change = prevRaw !== null ? raw - prevRaw : null;

  // فاز ۱: RCI + پیش‌نویس تفسیر — همان موتور واقعی
  const { rci: rciValue, reliable: reliableChange } = computeRci(raw, prevRaw, interp?.rci);
  const draft = shouldBuildDraft(si.type)
    ? buildInterpretationDraft({
        instrumentTitle: si.titleFa,
        raw,
        maxScore: rule.max,
        band,
        change,
        rciValue,
        reliableChange,
        direction: si.direction,
        items: items.map((it, i) => ({
          order: it.order,
          textFa: it.textFa,
          value: answers[i]!,
          maxValue: it.options.type === "likert" ? Math.max(...it.options.values) : it.options.max,
          safetyFlag: it.safetyFlag ?? false,
          reverseScored: it.reverseScored ?? false,
        })),
      })
    : null;

  await prisma.score.create({
    data: {
      assessmentId: assessment.id,
      rawScore: raw,
      severityBand: band?.key ?? null,
      changeFromPrevious: change,
      rciValue,
      reliableChange,
      interpretationDraft: draft,
      computedAt: completedAt,
    },
  });

  const safetyResponses = items
    .map((it, i) => ({ it, v: answers[i]! }))
    .filter(({ it, v }) => (it.safetyFlag ?? false) && v > 0)
    .map(({ it, v }) => ({
      itemText: it.textFa,
      value: v,
      maxValue: it.options.type === "likert" ? Math.max(...it.options.values) : it.options.max,
    }));

  await evaluateAlerts({
    therapistId: "seed",
    therapistPhone,
    therapistSafetyMessage: null,
    therapistAlertSettings: null,
    clientPseudonym: (await prisma.client.findUnique({ where: { id: clientId } }))!.pseudonymCode,
    clientId,
    assessmentId: assessment.id,
    instrumentCode: code,
    instrumentTitle: si.titleFa,
    instrumentCategory: si.category,
    direction: si.direction,
    rule: interp,
    rawScore: raw,
    prevRaw,
    firstRaw,
    completedCount: priorCount + 1,
    rciValue,
    safetyResponses,
  });

  // تاریخ واقعی هشدارها را به همان نوبت سنجش منتقل کن
  await prisma.alert.updateMany({
    where: { assessmentId: assessment.id },
    data: { createdAt: completedAt },
  });

  return { assessmentId: assessment.id, raw };
}

async function main() {
  console.log("شروع seed…");

  // ابزارها
  const instrMap = await seedInstruments();

  // درمانگر نمونه — پاک‌سازی و ساخت مجدد (به همراه داده‌های تستی باقی‌مانده)
  await prisma.therapist.deleteMany({ where: { phone: { not: THERAPIST_PHONE } } });
  const old = await prisma.therapist.findUnique({ where: { phone: THERAPIST_PHONE } });
  if (old) {
    await prisma.therapist.delete({ where: { id: old.id } }); // Cascade: نشست‌ها و مراجعان
  }
  const therapist = await prisma.therapist.create({
    data: {
      phone: THERAPIST_PHONE,
      fullName: "دکتر سارا محمدی",
      specialty: "روان‌شناس بالینی",
      licenseNo: "12345",
      timezone: "Asia/Tehran",
      termsAcceptedAt: ago(40),
      defaultInstruments: ["PHQ9", "GAD7", "SRS"],
      createdAt: ago(40),
    },
  });
  console.log("درمانگر نمونه:", THERAPIST_PHONE);

  // ─── مراجع ۱: روند بهبود ───
  const c1 = await addClient(therapist.id, "خانم مریم رضایی", "09121111111", 45, {
    dx: "افسردگی اساسی",
    tags: "هفته‌ای یک جلسه",
  });
  await giveConsent(c1.id, 43);
  const phq1 = [16, 14, 11, 9, 7, 5];
  const gad1 = [13, 11, 10, 8, 6, 5];
  const srs1 = [18, 20, 23, 26, 28, 33];
  for (let i = 0; i < 6; i++) {
    await completeFor(c1.id, THERAPIST_PHONE, "PHQ9", instrMap, 42 - i * 7, phqAnswers(phq1[i]!), i === 0 ? null : phq1[i - 1]!, phq1[0]!, i);
    await completeFor(c1.id, THERAPIST_PHONE, "GAD7", instrMap, 42 - i * 7 - 1, spreadSum(gad1[i]!, 7), i === 0 ? null : gad1[i - 1]!, gad1[0]!, i);
    await completeFor(c1.id, THERAPIST_PHONE, "SRS", instrMap, 42 - i * 7 - 2, srsFromTotal(srs1[i]!), i === 0 ? null : srs1[i - 1]!, srs1[0]!, i);
  }
  console.log("مراجع ۱ (بهبود):", c1.pseudonymCode);
  // هشدار اتحاد پایینِ جلسه اول مراجع ۱ در جلسات بعد بررسی و رسیدگی شده است
  const c1Drop = await prisma.alert.findFirst({
    where: { clientId: c1.id, type: "dropout_risk" },
    orderBy: { createdAt: "asc" },
  });
  if (c1Drop) {
    await prisma.alert.update({
      where: { id: c1Drop.id },
      data: { status: "acknowledged", acknowledgedAt: new Date(c1Drop.createdAt.getTime() + 7 * DAY) },
    });
  }

  // ─── مراجع ۲: روند بدتر شدن + هشدار deterioration باز ───
  const c2 = await addClient(therapist.id, "آقای علی کریمی", "09122222222", 60, {
    dx: "اضطراب فراگیر",
    tags: "پایش هفتگی",
  });
  await giveConsent(c2.id, 58);
  const phq2 = [8, 11, 9, 14, 19];
  const gad2 = [6, 8, 7, 10, 13];
  const srs2 = [30, 27, 28, 24, 20];
  for (let i = 0; i < 5; i++) {
    await completeFor(c2.id, THERAPIST_PHONE, "PHQ9", instrMap, 56 - i * 7, phqAnswers(phq2[i]!, i === 2 ? 1 : 0), i === 0 ? null : phq2[i - 1]!, phq2[0]!, i);
    await completeFor(c2.id, THERAPIST_PHONE, "GAD7", instrMap, 56 - i * 7 - 1, spreadSum(gad2[i]!, 7), i === 0 ? null : gad2[i - 1]!, gad2[0]!, i);
    await completeFor(c2.id, THERAPIST_PHONE, "SRS", instrMap, 56 - i * 7 - 2, srsFromTotal(srs2[i]!), i === 0 ? null : srs2[i - 1]!, srs2[0]!, i);
  }
  console.log("مراجع ۲ (بدتر شدن):", c2.pseudonymCode);
  // هشدار ایمنی تاریخی مراجع ۲ هم «رسیدگی‌شده»
  const c2Safety = await prisma.alert.findFirst({
    where: { clientId: c2.id, type: "safety" },
    orderBy: { createdAt: "asc" },
  });
  if (c2Safety) {
    await prisma.alert.update({
      where: { id: c2Safety.id },
      data: { status: "acknowledged", acknowledgedAt: new Date(c2Safety.createdAt.getTime() + 3 * 3600 * 1000) },
    });
  }

  // ─── مراجع ۳: ریسک ترک + فرم معوق + آیتم ایمنی رسیدگی‌شده ───
  const c3 = await addClient(therapist.id, "خانم نرگس احمدی", "09123333333", 70, {
    dx: "اختلال سازگاری",
    tags: "فوق‌حاد",
  });
  await giveConsent(c3.id, 68);
  const phq3 = [12, 12, 13, 12, 12];
  const srs3 = [32, 29, 25, 20, 18];
  for (let i = 0; i < 5; i++) {
    await completeFor(c3.id, THERAPIST_PHONE, "PHQ9", instrMap, 63 - i * 7, phqAnswers(phq3[i]!, i === 3 ? 1 : 0), i === 0 ? null : phq3[i - 1]!, phq3[0]!, i);
    await completeFor(c3.id, THERAPIST_PHONE, "SRS", instrMap, 63 - i * 7 - 2, srsFromTotal(srs3[i]!), i === 0 ? null : srs3[i - 1]!, srs3[0]!, i);
  }
  // هشدار ایمنی تاریخی → وضعیت «رسیدگی‌شده»
  const oldSafety = await prisma.alert.findFirst({
    where: { clientId: c3.id, type: "safety" },
    orderBy: { createdAt: "asc" },
  });
  if (oldSafety) {
    await prisma.alert.update({
      where: { id: oldSafety.id },
      data: { status: "acknowledged", acknowledgedAt: new Date(oldSafety.createdAt.getTime() + 2 * 3600 * 1000) },
    });
  }
  // فرم معوق: ارسال ۸ روز پیش با اعتبار ۳ روز
  await prisma.assessment.create({
    data: {
      clientId: c3.id,
      instrumentId: instrMap.get("PHQ9")!.id,
      assignedBy: therapist.id,
      bundleKey: null,
      status: "expired",
      accessTokenHash: sha256(generateToken()),
      tokenExpiresAt: ago(5),
      sentAt: ago(8),
    },
  });
  console.log("مراجع ۳ (ریسک ترک + معوق):", c3.pseudonymCode);

  // ─── مراجع ۴: تازه‌وارد، بدون رضایت — برای آزمون گیت رضایت ───
  const c4 = await addClient(therapist.id, "خانم هما نوری", "09124444444", 2, {
    dx: "اضطراب اجتماعی",
  });
  const bundleKey = "demo-bundle-" + generateToken(6);
  const expires = new Date(Date.now() + 72 * 3600 * 1000);
  const firstToken = generateToken();
  let first = true;
  for (const code of ["PHQ9", "GAD7", "SRS"]) {
    const token = first ? firstToken : generateToken();
    await prisma.assessment.create({
      data: {
        clientId: c4.id,
        instrumentId: instrMap.get(code)!.id,
        assignedBy: therapist.id,
        bundleKey,
        status: "sent",
        accessTokenHash: sha256(token),
        tokenExpiresAt: expires,
        sentAt: new Date(),
      },
    });
    first = false;
  }
  await sendSms(
    "09124444444",
    `دکتر سارا محمدی — سلام ه. عزیز\nلطفاً فرم‌های سنجش امروز را تکمیل کنید (حدود ۵ دقیقه):\nhttps://sanjeshyar.local/assess/${firstToken}\nاین لینک تا ۷۲ ساعت معتبر است.`
  );
  console.log("مراجع ۴ (بدون رضایت، بسته در انتظار):", c4.pseudonymCode);
  console.log("لینک فرم مراجع ۴ در صندوق پیامک توسعه ثبت شد.");

  // ─── مراجع ۵: خاتمه‌یافته موفق ───
  const c5 = await addClient(therapist.id, "آقای رضا موسوی", "09125555555", 120, {
    dx: "افسردگی خفیف",
    status: "discharged",
    tags: "خاتمه",
  });
  await giveConsent(c5.id, 118);
  const phq5 = [10, 8, 6, 4, 3];
  for (let i = 0; i < 5; i++) {
    await completeFor(c5.id, THERAPIST_PHONE, "PHQ9", instrMap, 112 - i * 14, phqAnswers(phq5[i]!), i === 0 ? null : phq5[i - 1]!, phq5[0]!, i);
  }
  console.log("مراجع ۵ (خاتمه‌یافته):", c5.pseudonymCode);

  const counts = await Promise.all([
    prisma.client.count(),
    prisma.assessment.count(),
    prisma.score.count(),
    prisma.alert.count(),
  ]);
  console.log(`پایان seed — مراجعان: ${counts[0]}, ارسال‌ها: ${counts[1]}, نمره‌ها: ${counts[2]}, هشدارها: ${counts[3]}`);
}

/** پاسخ‌های PHQ-9: توزیع روی آیتم‌های ۱ تا ۸؛ آیتم ۹ (ایمنی) جداگانه و تعمدی */
function phqAnswers(total: number, safety: number = 0): number[] {
  const rest = Math.max(0, total - safety);
  const answers = spreadSum(rest, 8);
  answers.push(safety);
  return answers;
}

/** توزیع n نمره likert 0-3 روی count آیتم (مجموع = n) */
function spreadSum(total: number, count: number): number[] {
  const answers: number[] = [];
  let remaining = total;
  for (let i = 0; i < count; i++) {
    const slots = count - i;
    const v = Math.min(3, Math.max(0, Math.round(remaining / slots)));
    answers.push(v);
    remaining -= v;
  }
  // جبران خطای گردکردن
  let diff = total - answers.reduce((s, v) => s + v, 0);
  for (let i = 0; diff !== 0 && i < count; i++) {
    const idx = diff > 0 ? count - 1 - i : i;
    const nv = answers[idx]! + (diff > 0 ? 1 : -1);
    if (nv >= 0 && nv <= 3) {
      answers[idx] = nv;
      diff += diff > 0 ? -1 : 1;
    }
  }
  return answers;
}

/** پاسخ‌های SRS بر اساس مجموع (۰ تا ۴۰) */
function srsFromTotal(total: number): number[] {
  const base = Math.floor(total / 4);
  const rest = total - base * 4;
  return [base, base, base, base].map((v, i) => v + (i < rest ? 1 : 0));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
