import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentTherapist } from "@/lib/session";
import { AUDIT_LABELS } from "@/lib/audit";
import { jDateTime } from "@/lib/jalali";

/** GET /api/audit — گزارش رخدادهای مربوط به درمانگر و مراجعان او */
export async function GET(req: NextRequest) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });

  const clients = await prisma.client.findMany({
    where: { therapistId: t.id },
    select: { pseudonymCode: true },
  });
  const pseudonyms = clients.map((c) => `client:${c.pseudonymCode}`);

  const logs = await prisma.auditLog.findMany({
    where: { OR: [{ actorId: t.id }, { actorId: { in: pseudonyms } }] },
    orderBy: { createdAt: "desc" },
    take: 150,
  });

  return NextResponse.json({
    ok: true,
    logs: logs.map((l) => ({
      id: l.id,
      actorRole: l.actorRole,
      actorLabel:
        l.actorRole === "therapist" ? (t.fullName ?? "درمانگر") : l.actorRole === "client" ? "مراجع" : "سیستم",
      action: l.action,
      actionLabel: AUDIT_LABELS[l.action] ?? l.action,
      entity: l.entity,
      entityId: l.entityId,
      ip: l.ip,
      createdAtFa: jDateTime(l.createdAt),
    })),
  });
}
