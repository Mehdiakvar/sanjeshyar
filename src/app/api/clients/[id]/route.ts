import { NextRequest, NextResponse } from "next/server";
import { eraseClient } from "@/lib/assessment";
import { clientIp, getCurrentTherapist } from "@/lib/session";
import { getClientSummary } from "@/lib/queries";
import { prisma } from "@/lib/db";
import { normalizePhone } from "@/lib/fa";
import { encryptField } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/clients/{id} — پرونده کامل مراجع (با ثبت audit) */
export async function GET(req: NextRequest, ctx: Ctx) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const { id } = await ctx.params;
  const summary = await getClientSummary(t.id, id);
  if (!summary) return NextResponse.json({ error: "مراجع یافت نشد" }, { status: 404 });
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "client_view",
    entity: "Client",
    entityId: id,
    ip: clientIp(req),
    meta: {},
  });
  return NextResponse.json({ ok: true, summary });
}

/** PATCH /api/clients/{id} — ویرایش وضعیت/اطلاعات مراجع */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const { id } = await ctx.params;
  const client = await prisma.client.findFirst({ where: { id, therapistId: t.id } });
  if (!client) return NextResponse.json({ error: "مراجع یافت نشد" }, { status: 404 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "داده نامعتبر" }, { status: 400 });

  const data: Record<string, unknown> = {};
  if (typeof body.displayName === "string" && body.displayName.trim())
    data.displayName = body.displayName.trim().slice(0, 80);
  if (typeof body.primaryDx === "string") data.primaryDx = body.primaryDx.trim().slice(0, 120) || null;
  if (typeof body.tags === "string") data.tags = body.tags.slice(0, 200);
  if (typeof body.dob === "string" || body.dob === null) data.dob = body.dob;
  if (typeof body.requireDobCheck === "boolean") data.requireDobCheck = body.requireDobCheck;
  if (typeof body.status === "string" && ["active", "paused", "discharged"].includes(body.status)) {
    data.status = body.status;
  }
  if (typeof body.phone === "string") {
    const phone = normalizePhone(body.phone);
    if (!phone) return NextResponse.json({ error: "شماره موبایل معتبر نیست" }, { status: 400 });
    data.phoneEncrypted = encryptField(phone);
    data.phoneLast4 = phone.slice(-4);
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "چیزی برای ذخیره نیست" }, { status: 400 });
  }

  await prisma.client.update({ where: { id }, data });
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "client_update",
    entity: "Client",
    entityId: id,
    ip: clientIp(req),
    meta: { fields: Object.keys(data) },
  });
  return NextResponse.json({ ok: true });
}

/** DELETE /api/clients/{id} — حذف/ناشناس‌سازی کامل داده (AC7) */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const { id } = await ctx.params;
  const res = await eraseClient({ therapistId: t.id, clientId: id, ip: clientIp(req) });
  if ("error" in res) return NextResponse.json({ error: res.error }, { status: res.code });
  return NextResponse.json({ ok: true });
}
