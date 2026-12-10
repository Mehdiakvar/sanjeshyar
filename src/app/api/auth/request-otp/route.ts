import { NextRequest, NextResponse } from "next/server";
import { requestOtp } from "@/lib/otp";
import { clientIp } from "@/lib/session";

/** POST /api/auth/request-otp — گام ۱ ورود درمانگر (۴.۱) */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.phone !== "string") {
    return NextResponse.json({ error: "شماره موبایل لازم است" }, { status: 400 });
  }
  const res = await requestOtp(body.phone, clientIp(req));
  if ("error" in res) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }
  return NextResponse.json({
    ok: true,
    provider: res.provider,
    devCode: res.devCode ?? null,
  });
}
