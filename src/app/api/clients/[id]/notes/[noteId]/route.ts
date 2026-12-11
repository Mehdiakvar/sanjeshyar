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

type Ctx = { params: Promise<{ id: string; noteId: string }> };

/** گارد مشترک: مالکیت مراجع + یادداشت */
async function loadNote(therapistId: string, clientId: string, noteId: string) {
  const client = await prisma.client.findFirst({ where: { id: clientId, therapistId } });
  if (!client || client.status === "erased") return { error: "مراجع یافت نشد", code: 404 } as const;
  const note = await prisma.progressNote.findFirst({ where: { id: noteId, clientId } });
  if (!note) return { error: "یادداشت یافت نشد", code: 404 } as const;
  return { note } as const;
}

/** GET /api/clients/{id}/notes/{noteId} — محتوای کامل یک یادداشت */
export async function GET(req: NextRequest, ctx: Ctx) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const { id, noteId } = await ctx.params;
  const res = await loadNote(t.id, id, noteId);
  if ("error" in res) return NextResponse.json({ error: res.error }, { status: res.code });

  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "note_view",
    entity: "ProgressNote",
    entityId: noteId,
    ip: clientIp(req),
    meta: { clientId: id, format: res.note.format },
  });

  return NextResponse.json({
    ok: true,
    note: {
      id: res.note.id,
      format: res.note.format,
      sessionNo: res.note.sessionNo,
      content: res.note.content as NoteContent,
      summary: res.note.summary,
      riskFlag: res.note.riskFlag,
      signed: Boolean(res.note.signedAt),
      signedAtISO: res.note.signedAt?.toISOString() ?? null,
      createdAtISO: res.note.createdAt.toISOString(),
      updatedAtISO: res.note.updatedAt.toISOString(),
    },
  });
}

/** PATCH /api/clients/{id}/notes/{noteId} — ویرایش (تا قبل از امضا) یا امضا */
export async function PATCH(req: NextRequest, ctx: Ctx) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const { id, noteId } = await ctx.params;
  const res = await loadNote(t.id, id, noteId);
  if ("error" in res) return NextResponse.json({ error: res.error }, { status: res.code });
  const note = res.note;

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "داده نامعتبر" }, { status: 400 });

  // امضای الکترونیک: پس از امضا محتوا قفل می‌شود
  if (body.sign === true) {
    if (note.signedAt) return NextResponse.json({ error: "این یادداشت قبلاً امضا شده است" }, { status: 409 });
    await prisma.progressNote.update({
      where: { id: note.id },
      data: { signedAt: new Date() },
    });
    await logAudit({
      actorId: t.id,
      actorRole: "therapist",
      action: "note_sign",
      entity: "ProgressNote",
      entityId: note.id,
      ip: clientIp(req),
      meta: { clientId: id, format: note.format },
    });
    return NextResponse.json({ ok: true, signed: true });
  }

  if (note.signedAt) {
    return NextResponse.json(
      { error: "یادداشت امضاشده قابل ویرایش نیست — برای تغییر، یادداشت جدید ثبت کنید." },
      { status: 409 }
    );
  }

  const data: Record<string, unknown> = {};
  if (typeof body.content === "object" && body.content !== null) {
    if (!isValidFormat(body.format ?? note.format))
      return NextResponse.json({ error: "قالب یادداشت معتبر نیست" }, { status: 400 });
    const format = (body.format ?? note.format) as NoteFormat;
    const content: NoteContent = normalizeContent(format, body.content);
    data.content = content as never;
    data.format = format;
    data.summary = noteSummary(format, content);
    data.riskFlag = noteRiskFlag(content);
  }
  if (body.sessionNo !== undefined) {
    const n = Number(body.sessionNo);
    data.sessionNo = Number.isFinite(n) && n > 0 && n < 10000 ? Math.round(n) : null;
  }
  if (Object.keys(data).length === 0)
    return NextResponse.json({ error: "چیزی برای ذخیره نیست" }, { status: 400 });

  await prisma.progressNote.update({ where: { id: note.id }, data });
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "note_update",
    entity: "ProgressNote",
    entityId: note.id,
    ip: clientIp(req),
    meta: { clientId: id, fields: Object.keys(data) },
  });
  return NextResponse.json({ ok: true });
}

/** DELETE /api/clients/{id}/notes/{noteId} — حذف با ثبت ممیزی (فقط یادداشت امضانشده) */
export async function DELETE(req: NextRequest, ctx: Ctx) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const { id, noteId } = await ctx.params;
  const res = await loadNote(t.id, id, noteId);
  if ("error" in res) return NextResponse.json({ error: res.error }, { status: res.code });

  await prisma.progressNote.delete({ where: { id: res.note.id } });
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "note_delete",
    entity: "ProgressNote",
    entityId: noteId,
    ip: clientIp(req),
    meta: { clientId: id, format: res.note.format },
  });
  return NextResponse.json({ ok: true });
}
