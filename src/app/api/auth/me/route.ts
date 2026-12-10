import { NextResponse } from "next/server";
import { getCurrentTherapist } from "@/lib/session";

/** GET /api/auth/me */
export async function GET() {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  return NextResponse.json({
    ok: true,
    therapist: {
      id: t.id,
      phone: t.phone,
      fullName: t.fullName,
      specialty: t.specialty,
      licenseNo: t.licenseNo,
      timezone: t.timezone,
      termsAcceptedAt: t.termsAcceptedAt,
      status: t.status,
    },
  });
}
