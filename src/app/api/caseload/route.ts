import { NextResponse } from "next/server";
import { getCurrentTherapist } from "@/lib/session";
import { getCaseload } from "@/lib/queries";
import { logAudit } from "@/lib/audit";

/** GET /api/caseload — نمای کل مراجعان (PRD ۱۰.۱ و ۷.۲) */
export async function GET() {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const rows = await getCaseload(t.id);
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "caseload_view",
    entity: "Caseload",
    entityId: null,
    meta: { count: rows.length },
  });
  return NextResponse.json({ ok: true, rows });
}
