import { prisma } from "./db";
import { decryptField, encryptField, generateBundleKey, generatePseudonym, generateToken, sha256 } from "./crypto";
import { sendSms } from "./sms";
import { logAudit } from "./audit";
import { faNum, normalizePhone, toEnDigits } from "./fa";
import {
  computeRawScore,
  computeRci,
  getBand,
  parseAlertSettings,
  parseInterpretationRule,
  parseScoringRule,
  type Band,
} from "./scoring";
import { buildInterpretationDraft, shouldBuildDraft } from "./interpret";
import { evaluateAlerts } from "./alerts";
import { DEFAULT_SAFETY_MESSAGE, SAFETY_TITLE, TOKEN_DEFAULT_EXPIRY_HOURS } from "./constants";

/**
 * منطق اصلی حلقه سنجش — جریان ۴.۴ PRD
 * یک پیامک = یک بسته سنجش = چند فرم زنجیره‌ای با توکن تازه‌شونده
 */

export async function findAssessmentByToken(token: string) {
  return prisma.assessment.findUnique({
    where: { accessTokenHash: sha256(token) },
    include: {
      client: true,
      instrument: { include: { items: { orderBy: { order: "asc" } } } },
    },
  });
}

/** فرم بعدیِ در انتظارِ همان بسته (برای زنجیره‌سازی) */
async function findNextPendingInBundle(bundleKey: string | null, excludeId: string) {
  if (!bundleKey) return null;
  return prisma.assessment.findFirst({
    where: {
      bundleKey,
      id: { not: excludeId },
      status: { in: ["sent", "opened"] },
      tokenExpiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "asc" },
  });
}

/** توکن تازه برای فرم بعدی — توکن خام فقط یک‌بار در حافظه تولید می‌شود */
async function refreshTokenFor(assessmentId: string): Promise<string> {
  const token = generateToken();
  await prisma.assessment.update({
    where: { id: assessmentId },
    data: { accessTokenHash: sha256(token) },
  });
  return token;
}

/** ارسال بسته سنجش: چند فرم + یک پیامک با لینک اول (۴.۴ گام ۲) */
export async function sendAssessmentBundle(input: {
  therapistId: string;
  clientId: string;
  instrumentCodes: string[];
  expiresInHours?: number;
  origin: string;
  ip: string;
}) {
  const client = await prisma.client.findFirst({
    where: { id: input.clientId, therapistId: input.therapistId, status: { not: "erased" } },
  });
  if (!client) return { error: "مراجع یافت نشد" as const };

  const found = await prisma.instrument.findMany({
    where: { code: { in: input.instrumentCodes }, active: true },
  });
  if (found.length === 0) return { error: "آزمون معتبری انتخاب نشده است" as const };
  if (found.length !== new Set(input.instrumentCodes).size) {
    return { error: "فهرست آزمون‌ها تکراری است" as const };
  }
  // ترتیب انتخاب درمانگر حفظ می‌شود (مثلاً PHQ9 → GAD7 → SRS)
  const instruments = input.instrumentCodes
    .map((code: string) => found.find((i) => i.code === code))
    .filter((i): i is NonNullable<typeof i> => Boolean(i));

  const expiresInHours = input.expiresInHours ?? TOKEN_DEFAULT_EXPIRY_HOURS;
  const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000);
  const bundleKey = generateBundleKey();
  let firstToken = "";

  for (const instrument of instruments) {
    const token = generateToken();
    if (!firstToken) firstToken = token;
    await prisma.assessment.create({
      data: {
        clientId: client.id,
        instrumentId: instrument.id,
        assignedBy: input.therapistId,
        bundleKey,
        status: "sent",
        accessTokenHash: sha256(token),
        tokenExpiresAt: expiresAt,
        sentAt: new Date(),
      },
    });
  }

  // ارسال پیامک به شماره رمزگشایی‌شده — بدون نام کامل در لینک (۹.۱)
  const therapist = await prisma.therapist.findUnique({ where: { id: input.therapistId } });
  const phone = client.phoneEncrypted ? decryptField(client.phoneEncrypted) ?? "" : "";
  const initials = client.displayName.trim().slice(0, 1);
  const minutes = instruments.reduce((s, x) => s + x.estMinutes, 0);
  const text =
    `${therapist?.fullName || "درمانگر شما"} — سلام${initials ? ` ${initials}.` : ""} عزیز\n` +
    `لطفاً فرم‌های سنجش امروز را تکمیل کنید (حدود ${faNum(minutes)} دقیقه):\n` +
    `${input.origin}/assess/${firstToken}\n` +
    `این لینک تا ${faNum(expiresInHours)} ساعت معتبر است.`;
  if (phone) await sendSms(phone, text);

  await logAudit({
    actorId: input.therapistId,
    actorRole: "therapist",
    action: "assessment_send",
    entity: "Assessment",
    entityId: bundleKey,
    ip: input.ip,
    meta: { instruments: input.instrumentCodes, clientId: client.id },
  });

  return { ok: true as const, bundleKey, link: `${input.origin}/assess/${firstToken}`, expiresAt };
}

export type SubmitResult =
  | { error: string; code: 400 | 403 | 404 | 410 }
  | {
      ok: true;
      raw: number;
      band: Band | null;
      change: number | null;
      safetyTriggered: boolean;
      supportTitle?: string;
      supportMessage?: string;
      nextToken?: string;
    };

/** ثبت پاسخ‌ها + نمره‌گذاری خودکار + هشدار — هسته AC2 و AC3 */
export async function submitResponses(input: {
  token: string;
  answers: { itemId: string; value: number }[];
  ip: string;
  userAgent: string;
}): Promise<SubmitResult> {
  const a = await findAssessmentByToken(input.token);
  if (!a) return { error: "فرم یافت نشد", code: 404 };
  const now = new Date();
  if (a.status === "completed") return { error: "این فرم قبلاً ثبت شده است", code: 410 };
  if (a.tokenExpiresAt < now || a.status === "expired")
    return { error: "زمان اعتبار این فرم به پایان رسیده است", code: 410 };

  const client = a.client;
  if (client.status === "erased") return { error: "این فرم یافت نشد", code: 404 };

  // ── گیت رضایت (AC6): بدون رضایت ثبت‌شده هیچ پاسخی پذیرفته نمی‌شود
  const consent = await prisma.consent.findFirst({
    where: { clientId: client.id, withdrawnAt: null },
  });
  if (!consent) return { error: "ابتدا رضایت‌نامه را تأیید کنید", code: 403 };

  // ── اعتبارسنجی پاسخ‌ها
  const rule = parseScoringRule(a.instrument.scoringRule);
  const items = a.instrument.items;
  const answerMap = new Map(input.answers.map((x) => [x.itemId, x.value]));
  const valuesByOrder = new Map<number, number>();
  const safetyResponses: { itemText: string; value: number; maxValue: number }[] = [];

  for (const item of items) {
    const v = answerMap.get(item.id);
    if (v === undefined) return { error: `پاسخ سؤال ${faNum(item.order)} ثبت نشده است`, code: 400 };
    if (!Number.isInteger(v)) return { error: "مقدار پاسخ نامعتبر است", code: 400 };
    const opts = item.optionsJson as { values?: number[]; min?: number; max?: number };
    const maxAllowed = opts.values ? Math.max(...opts.values) : opts.max ?? rule.reverseMax;
    if (v < 0 || v > maxAllowed) return { error: "مقدار پاسخ خارج از محدوده است", code: 400 };
    valuesByOrder.set(item.order, v);
    if (item.safetyFlag && v > 0) {
      safetyResponses.push({ itemText: item.textFa, value: v, maxValue: maxAllowed });
    }
  }

  const { raw } = computeRawScore(items, valuesByOrder, rule);

  // ── نوبت قبل و آمار روند
  const [prevCompleted, firstCompleted, priorCount] = await Promise.all([
    prisma.assessment.findFirst({
      where: {
        clientId: client.id,
        instrumentId: a.instrumentId,
        status: "completed",
        id: { not: a.id },
      },
      orderBy: { completedAt: "desc" },
      include: { score: true },
    }),
    prisma.assessment.findFirst({
      where: {
        clientId: client.id,
        instrumentId: a.instrumentId,
        status: "completed",
        id: { not: a.id },
      },
      orderBy: { completedAt: "asc" },
      include: { score: true },
    }),
    prisma.assessment.count({
      where: {
        clientId: client.id,
        instrumentId: a.instrumentId,
        status: "completed",
        id: { not: a.id },
      },
    }),
  ]);

  const prevRaw = prevCompleted?.score?.rawScore ?? null;
  const firstRaw = firstCompleted?.score?.rawScore ?? null;
  const interp = parseInterpretationRule(a.instrument.interpretationRule);
  const band = getBand(raw, interp);
  const change = prevRaw !== null ? raw - prevRaw : null;

  // ── فاز ۱: شاخص تغییر قابل‌اعتماد (۶.۲) با قطع معناداری از تنظیمات درمانگر
  const therapist = await prisma.therapist.findUnique({ where: { id: a.assignedBy } });
  const settings = parseAlertSettings(therapist?.alertSettings);
  const { rci: rciValue, reliable: reliableChange } = computeRci(
    raw,
    prevRaw,
    interp?.rci,
    settings.rciCutoff
  );

  // ── فاز ۱: پیش‌نویس تفسیر برای آزمون‌های تخصصی (۴.۶)
  const draft = shouldBuildDraft(a.instrument.type)
    ? buildInterpretationDraft({
        instrumentTitle: a.instrument.titleFa,
        raw,
        maxScore: rule.max,
        band,
        change,
        rciValue,
        reliableChange,
        direction: a.instrument.direction,
        items: items.map((it) => {
          const opts = it.optionsJson as { values?: number[]; max?: number };
          const maxValue = opts.values ? Math.max(...opts.values) : opts.max ?? rule.reverseMax;
          return {
            order: it.order,
            textFa: it.textFa,
            value: answerMap.get(it.id) ?? 0,
            maxValue,
            safetyFlag: it.safetyFlag,
            reverseScored: it.reverseScored,
          };
        }),
      })
    : null;

  // ── ذخیره در تراکنش
  await prisma.$transaction(async (tx) => {
    await tx.response.createMany({
      data: input.answers.map((x) => ({ assessmentId: a.id, itemId: x.itemId, value: x.value })),
    });
    await tx.score.create({
      data: {
        assessmentId: a.id,
        rawScore: raw,
        severityBand: band?.key ?? null,
        changeFromPrevious: change,
        rciValue,
        reliableChange,
        interpretationDraft: draft,
      },
    });
    await tx.assessment.update({
      where: { id: a.id },
      data: { status: "completed", completedAt: now, openedAt: a.openedAt ?? now },
    });
  });

  // ── موتور هشدار (۶.۳ و ۶.۴) — با RCI و تنظیمات درمانگر
  await evaluateAlerts({
    therapistId: therapist?.id ?? "",
    therapistPhone: therapist?.phone ?? "",
    therapistSafetyMessage: therapist?.safetyMessage ?? null,
    therapistAlertSettings: therapist?.alertSettings ?? null,
    clientPseudonym: client.pseudonymCode,
    clientId: client.id,
    assessmentId: a.id,
    instrumentCode: a.instrument.code,
    instrumentTitle: a.instrument.titleFa,
    instrumentCategory: a.instrument.category,
    direction: a.instrument.direction,
    rule: interp,
    rawScore: raw,
    prevRaw,
    firstRaw,
    completedCount: priorCount + 1,
    rciValue,
    safetyResponses,
  });

  // ── زمان‌بندی: نوبت بعدی طبق Schedule
  const schedule = await prisma.schedule.findUnique({
    where: { clientId_instrumentId: { clientId: client.id, instrumentId: a.instrumentId } },
  });
  if (schedule && schedule.active) {
    const days = schedule.frequency === "weekly" ? 7 : schedule.frequency === "biweekly" ? 14 : null;
    if (days) {
      await prisma.schedule.update({
        where: { id: schedule.id },
        data: { lastRunAt: now, nextDueAt: new Date(now.getTime() + days * 24 * 3600 * 1000) },
      });
    } else {
      await prisma.schedule.update({ where: { id: schedule.id }, data: { lastRunAt: now, active: false } });
    }
  }

  await logAudit({
    actorId: `client:${client.pseudonymCode}`,
    actorRole: "client",
    action: "assessment_submit",
    entity: "Assessment",
    entityId: a.id,
    ip: input.ip,
    meta: { instrument: a.instrument.code, raw, band: band?.key ?? null },
  });

  // ── فرم بعدی بسته: توکن تازه بده و برگردان
  let nextToken: string | undefined;
  const next = await findNextPendingInBundle(a.bundleKey, a.id);
  if (next) {
    nextToken = await refreshTokenFor(next.id);
  }

  const safetyTriggered = safetyResponses.length > 0;
  return {
    ok: true,
    raw,
    band,
    change,
    safetyTriggered,
    ...(safetyTriggered
      ? {
          supportTitle: SAFETY_TITLE,
          supportMessage: therapist?.safetyMessage || DEFAULT_SAFETY_MESSAGE,
        }
      : {}),
    nextToken,
  };
}

/** GET فرم عمومی: تعیین وضعیت توکن و زنجیره به فرم بعدی */
export async function resolvePublicAssessment(token: string) {
  const a = await findAssessmentByToken(token);
  if (!a) return { state: "not_found" as const };
  const now = new Date();

  const chainToNext = async () => {
    const next = await findNextPendingInBundle(a.bundleKey, a.id);
    if (next) {
      const fresh = await refreshTokenFor(next.id);
      return { state: "redirect" as const, token: fresh };
    }
    return null;
  };

  if (a.status === "completed") {
    const redirect = await chainToNext();
    return redirect ?? ({ state: "already_completed" as const, bundleDone: true } as const);
  }
  if (a.tokenExpiresAt < now) {
    const redirect = await chainToNext();
    return redirect ?? ({ state: "expired" as const } as const);
  }

  // بازکردن فرم توسط مراجع
  if (!a.openedAt) {
    await prisma.assessment.update({ where: { id: a.id }, data: { openedAt: now, status: "opened" } });
    await logAudit({
      actorId: `client:${a.client.pseudonymCode}`,
      actorRole: "client",
      action: "assessment_open",
      entity: "Assessment",
      entityId: a.id,
      ip: null,
      meta: { instrument: a.instrument.code },
    });
  }

  const consent = await prisma.consent.findFirst({
    where: { clientId: a.client.id, withdrawnAt: null },
  });
  return {
    state: "ready" as const,
    assessment: a,
    hasConsent: Boolean(consent),
  };
}

/** ثبت رضایت مراجع (۴.۳ / AC6) */
export async function acceptConsent(input: {
  token: string;
  consentTextVersion: string;
  ip: string;
  userAgent: string;
}) {
  const a = await findAssessmentByToken(input.token);
  if (!a) return { error: "فرم یافت نشد", code: 404 as const };
  const now = new Date();
  if (a.tokenExpiresAt < now) return { error: "زمان اعتبار این فرم به پایان رسیده است", code: 410 as const };
  if (a.status === "completed") return { error: "این فرم قبلاً ثبت شده است", code: 410 as const };

  const existing = await prisma.consent.findFirst({
    where: { clientId: a.client.id, withdrawnAt: null },
  });
  if (!existing) {
    await prisma.consent.create({
      data: {
        clientId: a.client.id,
        consentTextVersion: input.consentTextVersion,
        ip: input.ip,
        userAgent: input.userAgent.slice(0, 250),
      },
    });
    await logAudit({
      actorId: `client:${a.client.pseudonymCode}`,
      actorRole: "client",
      action: "consent_accept",
      entity: "Consent",
      entityId: a.client.id,
      ip: input.ip,
      meta: { version: input.consentTextVersion },
    });
  }
  return { ok: true as const };
}

/** حذف/ناشناس‌سازی کامل داده مراجع — AC7 و ۹.۲ */
export async function eraseClient(input: {
  therapistId: string;
  clientId: string;
  ip: string;
}) {
  const client = await prisma.client.findFirst({
    where: { id: input.clientId, therapistId: input.therapistId },
  });
  if (!client) return { error: "مراجع یافت نشد", code: 404 as const };

  await prisma.$transaction(async (tx) => {
    await tx.assessment.deleteMany({ where: { clientId: client.id } }); // پاسخ‌ها و نمره‌ها هم Cascade
    await tx.alert.deleteMany({ where: { clientId: client.id } });
    await tx.consent.deleteMany({ where: { clientId: client.id } });
    await tx.schedule.deleteMany({ where: { clientId: client.id } });
    await tx.client.update({
      where: { id: client.id },
      data: {
        displayName: "مراجع حذف‌شده",
        pseudonymCode: `${client.pseudonymCode}-E${Date.now() % 10000}`,
        phoneEncrypted: null,
        phoneLast4: null,
        dob: null,
        primaryDx: null,
        tags: "",
        status: "erased",
        erasedAt: new Date(),
        requireDobCheck: false,
      },
    });
  });

  await logAudit({
    actorId: input.therapistId,
    actorRole: "therapist",
    action: "client_erase",
    entity: "Client",
    entityId: client.id,
    ip: input.ip,
    meta: {},
  });
  return { ok: true as const };
}

/** ایجاد مراجع جدید با شماره رمزنگاری‌شده و شناسه ناشناس */
export async function createClient(input: {
  therapistId: string;
  displayName: string;
  phone: string;
  dob?: string | null;
  therapyStartDate?: Date;
  primaryDx?: string | null;
  tags?: string | null;
  requireDobCheck?: boolean;
  ip: string;
}) {
  const phone = normalizePhone(input.phone);
  if (!phone) return { error: "شماره موبایل معتبر نیست (۰۹xxxxxxxxx)" as const, code: 400 as const };
  if (!input.displayName.trim()) return { error: "نام مراجع را وارد کنید" as const, code: 400 as const };

  const pseudonymCode = generatePseudonym();
  const client = await prisma.client.create({
    data: {
      therapistId: input.therapistId,
      displayName: input.displayName.trim(),
      pseudonymCode,
      phoneEncrypted: encryptField(phone),
      phoneLast4: phone.slice(-4),
      dob: input.dob || null,
      therapyStartDate: input.therapyStartDate || new Date(),
      primaryDx: input.primaryDx?.trim() || null,
      tags: input.tags?.trim() || "",
      requireDobCheck: input.requireDobCheck ?? false,
    },
  });
  await logAudit({
    actorId: input.therapistId,
    actorRole: "therapist",
    action: "client_create",
    entity: "Client",
    entityId: client.id,
    ip: input.ip,
    meta: { pseudonym: pseudonymCode },
  });
  return { ok: true as const, client };
}

/** تطبیق تاریخ تولد برای احراز سبک (۴.۴) */
export function checkDobMatch(clientDob: string, enteredISO: string): boolean {
  return toEnDigits(clientDob) === toEnDigits(enteredISO);
}
