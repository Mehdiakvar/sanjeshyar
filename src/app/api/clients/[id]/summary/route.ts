import { NextRequest, NextResponse } from "next/server";
import { clientIp, getCurrentTherapist } from "@/lib/session";
import { getClientSummary } from "@/lib/queries";
import { logAudit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/clients/{id}/summary — خلاصه پیش‌جلسه (PRD ۱۰.۱ و ۷.۱) */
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
    meta: { view: "summary" },
  });
  return NextResponse.json({ ok: true, summary });
}
