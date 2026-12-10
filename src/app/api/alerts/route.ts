import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentTherapist } from "@/lib/session";

/** GET /api/alerts?status=open — فهرست هشدارهای مراجعان خود درمانگر */
export async function GET(req: NextRequest) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });

  const status = req.nextUrl.searchParams.get("status");
  const where: Record<string, unknown> = { client: { therapistId: t.id } };
  if (status && ["open", "acknowledged", "resolved"].includes(status)) {
    where.status = status;
  }

  const alerts = await prisma.alert.findMany({
    where: where as never,
    include: { client: { select: { displayName: true, pseudonymCode: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const rank: Record<string, number> = { critical: 0, warning: 1, info: 2 };
  alerts.sort((a, b) => (rank[a.severity] ?? 3) - (rank[b.severity] ?? 3));

  return NextResponse.json({
    ok: true,
    alerts: alerts.map((a) => ({
      id: a.id,
      clientId: a.clientId,
      clientName: a.client.displayName,
      pseudonym: a.client.pseudonymCode,
      type: a.type,
      severity: a.severity,
      status: a.status,
      message: a.message,
      createdAtISO: a.createdAt.toISOString(),
      acknowledgedAtISO: a.acknowledgedAt?.toISOString() ?? null,
    })),
  });
}
