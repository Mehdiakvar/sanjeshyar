import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/assessment";
import { clientIp, getCurrentTherapist } from "@/lib/session";
import { prisma } from "@/lib/db";

/** POST /api/clients — ایجاد مراجع (PRD ۱۰.۱) */
export async function POST(req: NextRequest) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  if (!t.termsAcceptedAt || !t.fullName) {
    return NextResponse.json({ error: "ابتدا پروفایل را کامل کنید" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "داده نامعتبر" }, { status: 400 });

  const res = await createClient({
    therapistId: t.id,
    displayName: String(body.displayName ?? ""),
    phone: String(body.phone ?? ""),
    dob: typeof body.dob === "string" && body.dob ? body.dob : null,
    therapyStartDate: body.therapyStartDateISO ? new Date(body.therapyStartDateISO) : undefined,
    primaryDx: typeof body.primaryDx === "string" ? body.primaryDx : null,
    tags: typeof body.tags === "string" ? body.tags : null,
    requireDobCheck: Boolean(body.requireDobCheck),
    ip: clientIp(req),
  });
  if ("error" in res) return NextResponse.json({ error: res.error }, { status: res.code });
  return NextResponse.json({
    ok: true,
    client: { id: res.client.id, pseudonymCode: res.client.pseudonymCode },
  });
}

/** GET /api/clients — فهرست مختصر مراجعان خود درمانگر (بدون داده بالینی) */
export async function GET() {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const clients = await prisma.client.findMany({
    where: { therapistId: t.id, status: { not: "erased" } },
    select: {
      id: true,
      displayName: true,
      pseudonymCode: true,
      status: true,
      tags: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ ok: true, clients });
}
