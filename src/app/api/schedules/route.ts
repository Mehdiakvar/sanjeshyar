import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clientIp, getCurrentTherapist } from "@/lib/session";
import { logAudit } from "@/lib/audit";

/**
 * POST /api/schedules — تنظیم زمان‌بندی دوره‌ای برای یک مراجع (ماهیت Schedule در مدل داده)
 * body: { clientId, instrumentCode, frequency: weekly|biweekly|per_session|once|none }
 */
export async function POST(req: NextRequest) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body.clientId !== "string" || typeof body.instrumentCode !== "string") {
    return NextResponse.json({ error: "مراجع و آزمون لازم است" }, { status: 400 });
  }
  const frequency = String(body.frequency ?? "");
  if (!["weekly", "biweekly", "per_session", "once", "none"].includes(frequency)) {
    return NextResponse.json({ error: "تناوب نامعتبر است" }, { status: 400 });
  }

  const client = await prisma.client.findFirst({
    where: { id: body.clientId, therapistId: t.id, status: { not: "erased" } },
  });
  if (!client) return NextResponse.json({ error: "مراجع یافت نشد" }, { status: 404 });
  const instrument = await prisma.instrument.findFirst({
    where: { code: body.instrumentCode, active: true },
  });
  if (!instrument) return NextResponse.json({ error: "آزمون یافت نشد" }, { status: 404 });

  if (frequency === "none") {
    await prisma.schedule.deleteMany({ where: { clientId: client.id, instrumentId: instrument.id } });
    await logAudit({
      actorId: t.id,
      actorRole: "therapist",
      action: "schedule_update",
      entity: "Schedule",
      entityId: client.id,
      ip: clientIp(req),
      meta: { instrument: instrument.code, frequency: null },
    });
    return NextResponse.json({ ok: true, removed: true });
  }

  const days = frequency === "weekly" ? 7 : frequency === "biweekly" ? 14 : null;
  await prisma.schedule.upsert({
    where: { clientId_instrumentId: { clientId: client.id, instrumentId: instrument.id } },
    update: { frequency, active: true, nextDueAt: days ? new Date(Date.now() + days * 24 * 3600 * 1000) : null },
    create: {
      clientId: client.id,
      instrumentId: instrument.id,
      frequency,
      active: true,
      nextDueAt: days ? new Date(Date.now() + days * 24 * 3600 * 1000) : null,
    },
  });
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "schedule_update",
    entity: "Schedule",
    entityId: client.id,
    ip: clientIp(req),
    meta: { instrument: instrument.code, frequency },
  });
  return NextResponse.json({ ok: true });
}
