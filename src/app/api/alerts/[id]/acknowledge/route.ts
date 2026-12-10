import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clientIp, getCurrentTherapist } from "@/lib/session";
import { logAudit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/alerts/{id}/acknowledge — رسیدگی به هشدار (PRD ۱۰.۱؛ AC3: هشدار ایمنی تا رسیدگی باز می‌ماند) */
export async function POST(req: NextRequest, ctx: Ctx) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const { id } = await ctx.params;

  const alert = await prisma.alert.findFirst({
    where: { id, client: { therapistId: t.id } },
  });
  if (!alert) return NextResponse.json({ error: "هشدار یافت نشد" }, { status: 404 });
  if (alert.status !== "open") {
    return NextResponse.json({ ok: true, status: alert.status });
  }

  await prisma.alert.update({
    where: { id },
    data: { status: "acknowledged", acknowledgedAt: new Date() },
  });
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "alert_ack",
    entity: "Alert",
    entityId: id,
    ip: clientIp(req),
    meta: { type: alert.type, severity: alert.severity },
  });
  return NextResponse.json({ ok: true, status: "acknowledged" });
}
