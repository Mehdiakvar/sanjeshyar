import { NextRequest, NextResponse } from "next/server";
import { findAssessmentByToken, checkDobMatch } from "@/lib/assessment";
import { jalaliToISODate, isJalaliValid } from "@/lib/jalali";

type Ctx = { params: Promise<{ token: string }> };

/**
 * POST /api/assess/{token}/verify-dob — احراز سبک: توکن + تأیید تاریخ تولد (۴.۴ گام ۳)
 */
export async function POST(req: NextRequest, ctx: Ctx) {
  const { token } = await ctx.params;
  const body = await req.json().catch(() => null);
  const jy = Number(body?.jy);
  const jm = Number(body?.jm);
  const jd = Number(body?.jd);
  if (!isJalaliValid(jy, jm, jd)) {
    return NextResponse.json({ error: "تاریخ تولد معتبر نیست" }, { status: 400 });
  }

  const a = await findAssessmentByToken(token);
  if (!a) return NextResponse.json({ error: "فرم یافت نشد" }, { status: 404 });
  if (a.status === "completed") return NextResponse.json({ error: "این فرم ثبت شده است" }, { status: 410 });
  if (a.tokenExpiresAt < new Date()) {
    return NextResponse.json({ error: "زمان اعتبار فرم به پایان رسیده است" }, { status: 410 });
  }
  if (!a.client.requireDobCheck || !a.client.dob) {
    return NextResponse.json({ ok: true });
  }
  const enteredISO = jalaliToISODate(jy, jm, jd);
  if (!checkDobMatch(a.client.dob, enteredISO)) {
    return NextResponse.json({ error: "تاریخ تولد با اطلاعات ثبت‌شده مطابقت ندارد" }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
