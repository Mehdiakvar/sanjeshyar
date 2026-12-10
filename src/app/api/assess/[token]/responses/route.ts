import { NextRequest, NextResponse } from "next/server";
import { submitResponses } from "@/lib/assessment";
import { clientIp } from "@/lib/session";

type Ctx = { params: Promise<{ token: string }> };

/**
 * POST /api/assess/{token}/responses — ثبت پاسخ‌ها + نمره‌گذاری خودکار (PRD ۱۰.۱)
 * نمره خام به مراجع نمایش داده نمی‌شود؛ خروجی فقط وضعیت، پیام حمایتی و توکن فرم بعدی است.
 */
export async function POST(req: NextRequest, ctx: Ctx) {
  const { token } = await ctx.params;
  const body = await req.json().catch(() => null);
  const answers = body?.answers;
  if (!Array.isArray(answers)) {
    return NextResponse.json({ error: "پاسخ‌ها ارسال نشده است" }, { status: 400 });
  }
  const clean = answers
    .filter((x: unknown) => {
      if (typeof x !== "object" || x === null) return false;
      const o = x as { itemId?: unknown; value?: unknown };
      return typeof o.itemId === "string" && typeof o.value === "number";
    })
    .map((x: { itemId: string; value: number }) => ({ itemId: x.itemId, value: x.value }));

  const res = await submitResponses({
    token,
    answers: clean,
    ip: clientIp(req),
    userAgent: req.headers.get("user-agent") ?? "",
  });

  if ("error" in res) {
    return NextResponse.json(
      { error: res.error, needsConsent: res.code === 403 },
      { status: res.code }
    );
  }

  return NextResponse.json({
    ok: true,
    safetyTriggered: res.safetyTriggered,
    supportTitle: res.supportTitle ?? null,
    supportMessage: res.supportMessage ?? null,
    nextToken: res.nextToken ?? null,
  });
}
