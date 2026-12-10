import { NextResponse } from "next/server";
import { getCurrentTherapist } from "@/lib/session";
import { listInstruments } from "@/lib/queries";
import { logAudit } from "@/lib/audit";

/** GET /api/instruments — کتابخانه آزمون (PRD ۱۰.۱ و بخش ۸) */
export async function GET() {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const instruments = await listInstruments();
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "instruments_view",
    entity: "Instrument",
    meta: { count: instruments.length },
  });
  return NextResponse.json({ ok: true, instruments });
}
