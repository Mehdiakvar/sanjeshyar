import { NextRequest, NextResponse } from "next/server";
import { resolvePublicAssessment } from "@/lib/assessment";
import { prisma } from "@/lib/db";
import { CONSENT_TEXT_VERSION } from "@/lib/constants";
import { baseUrlFromRequest } from "@/lib/sms";

type Ctx = { params: Promise<{ token: string }> };

/**
 * GET /api/assess/{token} — بارگذاری فرم برای مراجع (عمومی، توکن‌محور — PRD ۱۰.۱)
 * هیچ داده حساس (نام، safety flag، قانون نمره) به کلاینت منتقل نمی‌شود.
 */
export async function GET(req: NextRequest, ctx: Ctx) {
  const { token } = await ctx.params;
  const res = await resolvePublicAssessment(token);

  if (res.state === "not_found") {
    return NextResponse.json({ error: "فرم یافت نشد" }, { status: 404 });
  }
  if (res.state === "redirect") {
    return NextResponse.json({ state: "redirect", nextToken: res.token });
  }
  if (res.state === "already_completed" || res.state === "expired") {
    return NextResponse.json({ state: res.state });
  }

  const a = res.assessment;
  const client = a.client;

  const bundleRemaining = a.bundleKey
    ? await prisma.assessment.count({
        where: { bundleKey: a.bundleKey, status: { in: ["sent", "opened"] }, id: { not: a.id } },
      })
    : 0;

  return NextResponse.json({
    state: "ready",
    instrument: {
      code: a.instrument.code,
      titleFa: a.instrument.titleFa,
      introFa: a.instrument.introFa,
      numItems: a.instrument.items.length,
    },
    items: a.instrument.items.map((it) => ({
      id: it.id,
      order: it.order,
      textFa: it.textFa,
      responseType: it.responseType,
      options: it.optionsJson,
    })),
    hasConsent: res.hasConsent,
    requireDob: client.requireDobCheck && Boolean(client.dob),
    consentTextVersion: CONSENT_TEXT_VERSION,
    expiresAtISO: a.tokenExpiresAt.toISOString(),
    bundleRemaining,
  });
}
