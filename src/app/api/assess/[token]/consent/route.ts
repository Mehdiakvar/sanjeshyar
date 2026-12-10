import { NextRequest, NextResponse } from "next/server";
import { acceptConsent } from "@/lib/assessment";
import { clientIp } from "@/lib/session";
import { CONSENT_TEXT_VERSION } from "@/lib/constants";

type Ctx = { params: Promise<{ token: string }> };

/** POST /api/assess/{token}/consent — ثبت رضایت آگاهانه مراجع (۴.۳ / AC6) */
export async function POST(req: NextRequest, ctx: Ctx) {
  const { token } = await ctx.params;
  const res = await acceptConsent({
    token,
    consentTextVersion: CONSENT_TEXT_VERSION,
    ip: clientIp(req),
    userAgent: req.headers.get("user-agent") ?? "",
  });
  if ("error" in res) return NextResponse.json({ error: res.error }, { status: res.code });
  return NextResponse.json({ ok: true });
}
