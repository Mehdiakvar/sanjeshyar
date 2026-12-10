import { NextRequest, NextResponse } from "next/server";
import { sendAssessmentBundle } from "@/lib/assessment";
import { clientIp, getCurrentTherapist } from "@/lib/session";
import { baseUrlFromRequest } from "@/lib/sms";
import { TOKEN_DEFAULT_EXPIRY_HOURS } from "@/lib/constants";

/** POST /api/assessments — ارسال بسته سنجش به مراجع (PRD ۱۰.۱) */
export async function POST(req: NextRequest) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  if (!t.termsAcceptedAt || !t.fullName) {
    return NextResponse.json({ error: "ابتدا پروفایل را کامل کنید" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body.clientId !== "string" || !Array.isArray(body.instrumentCodes)) {
    return NextResponse.json({ error: "مراجع و فهرست آزمون‌ها لازم است" }, { status: 400 });
  }
  const codes = body.instrumentCodes.filter((c: unknown) => typeof c === "string");
  if (codes.length === 0) {
    return NextResponse.json({ error: "حداقل یک آزمون انتخاب کنید" }, { status: 400 });
  }
  const expiresInHours =
    typeof body.expiresInHours === "number" && body.expiresInHours > 0 && body.expiresInHours <= 24 * 30
      ? body.expiresInHours
      : TOKEN_DEFAULT_EXPIRY_HOURS;

  const res = await sendAssessmentBundle({
    therapistId: t.id,
    clientId: body.clientId,
    instrumentCodes: codes,
    expiresInHours,
    origin: baseUrlFromRequest(req),
    ip: clientIp(req),
  });
  if ("error" in res) return NextResponse.json({ error: res.error }, { status: 400 });
  return NextResponse.json({ ok: true, bundleKey: res.bundleKey, link: res.link, expiresAt: res.expiresAt });
}
