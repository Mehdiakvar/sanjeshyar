import { NextRequest, NextResponse } from "next/server";
import { verifyOtp } from "@/lib/otp";
import { clientIp, createSession } from "@/lib/session";
import { logAudit } from "@/lib/audit";

/** POST /api/auth/verify-otp — گام ۲ ورود + ساخت نشست امن */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.phone !== "string" || typeof body.code !== "string") {
    return NextResponse.json({ error: "شماره موبایل و کد لازم است" }, { status: 400 });
  }
  const res = await verifyOtp(body.phone, body.code);
  if ("error" in res) {
    await logAudit({
      actorId: "anonymous",
      actorRole: "therapist",
      action: "login_failed",
      entity: "Auth",
      ip: clientIp(req),
      meta: { reason: res.error },
    });
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  await createSession(res.therapist.id);
  await logAudit({
    actorId: res.therapist.id,
    actorRole: "therapist",
    action: "login_success",
    entity: "Auth",
    ip: clientIp(req),
    meta: {},
  });

  const needsProfile = !res.therapist.fullName || !res.therapist.termsAcceptedAt;
  return NextResponse.json({ ok: true, needsProfile });
}
