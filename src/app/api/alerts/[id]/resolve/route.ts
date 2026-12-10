import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clientIp, getCurrentTherapist } from "@/lib/session";
import { logAudit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/alerts/{id}/resolve — بستن هشدار */
export async function POST(req: NextRequest, ctx: Ctx) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const { id } = await ctx.params;

  const alert = await prisma.alert.findFirst({
    where: { id, client: { therapistId: t.id } },
  });
  if (!alert) return NextResponse.json({ error: "هشدار یافت نشد" }, { status: 404 });

  await prisma.alert.update({
    where: { id },
    data: {
      status: "resolved",
      resolvedAt: new Date(),
      acknowledgedAt: alert.acknowledgedAt ?? new Date(),
    },
  });
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "alert_resolve",
    entity: "Alert",
    entityId: id,
    ip: clientIp(req),
    meta: { type: alert.type },
  });
  return NextResponse.json({ ok: true, status: "resolved" });
}
