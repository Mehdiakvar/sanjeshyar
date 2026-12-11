import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clientIp, getCurrentTherapist } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import {
  isValidFormat,
  normalizeContent,
  noteSummary,
  noteRiskFlag,
  type NoteContent,
  type NoteFormat,
} from "@/lib/notes";
import { setRedFlag } from "@/lib/docs";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/clients/{id}/notes — فهرست یادداشت‌های جلسه (خلاصه‌ها) */
export async function GET(req: NextRequest, ctx: Ctx) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const { id } = await ctx.params;
  const client = await prisma.client.findFirst({ where: { id, therapistId: t.id } });
  if (!client || client.status === "erased")
    return NextResponse.json({ error: "مراجع یافت نشد" }, { status: 404 });

  const url = new URL(req.url);
  const format = url.searchParams.get("format");

  const notes = await prisma.progressNote.findMany({
    where: { clientId: id, ...(format && isValidFormat(format) ? { format } : {}) },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "note_view",
    entity: "ProgressNote",
    entityId: null,
    ip: clientIp(req),
    meta: { clientId: id, list: true, count: notes.length },
  });

  return NextResponse.json({
    ok: true,
    notes: notes.map((n) => ({
      id: n.id,
      format: n.format,
      sessionNo: n.sessionNo,
      summary: n.summary,
      riskFlag: n.riskFlag,
      signed: Boolean(n.signedAt),
      signedAtISO: n.signedAt?.toISOString() ?? null,
      createdAtISO: n.createdAt.toISOString(),
      updatedAtISO: n.updatedAt.toISOString(),
    })),
  });
}

/** POST /api/clients/{id}/notes — ثبت یادداشت جدید */
export async function POST(req: NextRequest, ctx: Ctx) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const { id } = await ctx.params;
  const client = await prisma.client.findFirst({ where: { id, therapistId: t.id } });
  if (!client || client.status === "erased")
    return NextResponse.json({ error: "مراجع یافت نشد" }, { status: 404 });

  const body = await req.json().catch(() => null);
  if (!body || !isValidFormat(body.format))
    return NextResponse.json({ error: "قالب یادداشت معتبر نیست" }, { status: 400 });

  const format = body.format as NoteFormat;
  const content: NoteContent = normalizeContent(format, body.content);
  const sessionNo =
    Number.isFinite(Number(body.sessionNo)) && Number(body.sessionNo) > 0 && Number(body.sessionNo) < 10000
      ? Math.round(Number(body.sessionNo))
      : null;

  const summary = noteSummary(format, content);
  const riskFlag = noteRiskFlag(content);

  const created = await prisma.progressNote.create({
    data: {
      clientId: id,
      format,
      sessionNo,
      content: content as never,
      summary,
      riskFlag,
      createdBy: t.id,
    },
  });

  // نکته پرخطر در یادداشت → فعال‌سازی پرچم قرمز پرونده
  if (riskFlag) {
    const riskText = String((content as unknown as Record<string, unknown>).riskNote ?? "").slice(0, 400);
    await setRedFlag({ clientId: id, flag: true, reason: `یادداشت جلسه: ${riskText || "نکته پرخطر"}`, ip: clientIp(req) });
  }

  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "note_create",
    entity: "ProgressNote",
    entityId: created.id,
    ip: clientIp(req),
    meta: { clientId: id, format, riskFlag, sessionNo },
  });

  return NextResponse.json({ ok: true, noteId: created.id, summary, riskFlag });
}
