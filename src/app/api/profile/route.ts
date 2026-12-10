import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clientIp, getCurrentTherapist } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { parseAlertSettings } from "@/lib/scoring";

/**
 * POST /api/profile — تکمیل پروفایل و پذیرش شرایط (۴.۱ گام ۲ و ۳)
 */
export async function POST(req: NextRequest) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "داده نامعتبر" }, { status: 400 });

  if (typeof body.fullName !== "string" || !body.fullName.trim()) {
    return NextResponse.json({ error: "نام و نام خانوادگی لازم است" }, { status: 400 });
  }
  if (body.acceptTerms !== true) {
    return NextResponse.json({ error: "پذیرش شرایط استفاده لازم است" }, { status: 400 });
  }

  const data: Record<string, unknown> = {
    fullName: body.fullName.trim().slice(0, 80),
    specialty: typeof body.specialty === "string" ? body.specialty.trim().slice(0, 80) : null,
    licenseNo: typeof body.licenseNo === "string" ? body.licenseNo.trim().slice(0, 30) : null,
  };
  if (typeof body.timezone === "string" && body.timezone.length < 50) data.timezone = body.timezone;
  const firstTerms = !t.termsAcceptedAt;
  if (firstTerms) data.termsAcceptedAt = new Date();
  if (typeof body.safetyMessage === "string") data.safetyMessage = body.safetyMessage.slice(0, 2000);
  if (Array.isArray(body.defaultInstruments)) data.defaultInstruments = body.defaultInstruments;
  if (body.alertSettings && typeof body.alertSettings === "object") {
    // اعتبارسنجی و سلب ایمنی: هشدار safety هرگز غیرقابل‌فعال‌شدن نیست (۶.۴)
    const parsed = parseAlertSettings(body.alertSettings);
    data.alertSettings = parsed;
  }

  await prisma.therapist.update({ where: { id: t.id }, data });

  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "profile_update",
    entity: "Therapist",
    entityId: t.id,
    ip: clientIp(req),
    meta: {},
  });
  if (firstTerms) {
    await logAudit({
      actorId: t.id,
      actorRole: "therapist",
      action: "terms_accept",
      entity: "Therapist",
      entityId: t.id,
      ip: clientIp(req),
      meta: {},
    });
  }
  return NextResponse.json({ ok: true });
}

/** PATCH /api/profile — به‌روزرسانی تنظیمات (پیام ایمنی، بسته پیش‌فرض، ...) */
export async function PATCH(req: NextRequest) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "داده نامعتبر" }, { status: 400 });

  const data: Record<string, unknown> = {};
  if (typeof body.fullName === "string" && body.fullName.trim())
    data.fullName = body.fullName.trim().slice(0, 80);
  if (typeof body.specialty === "string") data.specialty = body.specialty.trim().slice(0, 80);
  if (typeof body.licenseNo === "string") data.licenseNo = body.licenseNo.trim().slice(0, 30);
  if (typeof body.timezone === "string" && body.timezone.length < 50) data.timezone = body.timezone;
  if (typeof body.safetyMessage === "string" && body.safetyMessage.length <= 2000)
    data.safetyMessage = body.safetyMessage;
  if (Array.isArray(body.defaultInstruments))
    data.defaultInstruments = body.defaultInstruments.filter((x: unknown) => typeof x === "string");
  if (body.alertSettings && typeof body.alertSettings === "object") {
    const parsed = parseAlertSettings(body.alertSettings);
    data.alertSettings = parsed;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "چیزی برای ذخیره نیست" }, { status: 400 });
  }
  await prisma.therapist.update({ where: { id: t.id }, data });
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "profile_update",
    entity: "Therapist",
    entityId: t.id,
    ip: clientIp(req),
    meta: { fields: Object.keys(data) },
  });
  return NextResponse.json({ ok: true });
}
