import { NextResponse } from "next/server";
import { destroySession, getCurrentTherapist } from "@/lib/session";
import { logAudit } from "@/lib/audit";

/** POST /api/auth/logout */
export async function POST() {
  const t = await getCurrentTherapist();
  await destroySession();
  if (t) {
    await logAudit({
      actorId: t.id,
      actorRole: "therapist",
      action: "logout",
      entity: "Auth",
      meta: {},
    });
  }
  return NextResponse.json({ ok: true });
}
