import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { clientIp, getCurrentTherapist } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { normalizeIntake, deriveRedFlag, isIntakeMeaningful, type IntakeData } from "@/lib/intake";
import { setRedFlag } from "@/lib/docs";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/clients/{id}/intake — فرم پذیرش مراجع */
export async function GET(req: NextRequest, ctx: Ctx) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const { id } = await ctx.params;
  const client = await prisma.client.findFirst({ where: { id, therapistId: t.id } });
  if (!client || client.status === "erased")
    return NextResponse.json({ error: "مراجع یافت نشد" }, { status: 404 });

  const intake = await prisma.intake.findUnique({ where: { clientId: id } });
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "intake_view",
    entity: "Intake",
    entityId: intake?.id ?? null,
    ip: clientIp(req),
    meta: { clientId: id },
  });
  return NextResponse.json({
    ok: true,
    intake: intake
      ? {
          id: intake.id,
          data: intake.data as IntakeData,
          createdAtISO: intake.createdAt.toISOString(),
          updatedAtISO: intake.updatedAt.toISOString(),
        }
      : null,
    redFlag: { active: client.redFlag, note: client.redFlagNote, sinceISO: client.redFlagAt?.toISOString() ?? null },
  });
}

/** PUT /api/clients/{id}/intake — ذخیره/به‌روزرسانی فرم پذیرش (یک نسخه به ازای مراجع) */
export async function PUT(req: NextRequest, ctx: Ctx) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  const { id } = await ctx.params;
  const client = await prisma.client.findFirst({ where: { id, therapistId: t.id } });
  if (!client || client.status === "erased")
    return NextResponse.json({ error: "مراجع یافت نشد" }, { status: 404 });

  const body = await req.json().catch(() => null);
  if (!body || typeof body.data !== "object")
    return NextResponse.json({ error: "داده فرم نامعتبر است" }, { status: 400 });

  const data = normalizeIntake(body.data);
  if (!isIntakeMeaningful(data)) {
    return NextResponse.json(
      { error: "فرم پذیرش خالی است — حداقل شکایت اصلی یا یکی از بخش‌ها را تکمیل کنید." },
      { status: 400 }
    );
  }

  const existing = await prisma.intake.findUnique({ where: { clientId: id } });
  const saved = existing
    ? await prisma.intake.update({ where: { id: existing.id }, data: { data: data as never } })
    : await prisma.intake.create({
        data: { clientId: id, data: data as never, createdBy: t.id },
      });

  // منطق پرچم قرمز (غیرقابل دورزدن — غربالگری ریسک)
  const { flag, reasons } = deriveRedFlag(data);
  const reason = reasons.length > 0 ? reasons.join("؛ ") : null;
  const redChanged = await setRedFlag({
    clientId: id,
    flag,
    reason,
    ip: clientIp(req),
  });

  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "intake_save",
    entity: "Intake",
    entityId: saved.id,
    ip: clientIp(req),
    meta: { clientId: id, redFlag: flag, updated: Boolean(existing) },
  });

  return NextResponse.json({
    ok: true,
    intakeId: saved.id,
    redFlag: flag,
    redFlagReasons: reasons,
    redFlagChanged: redChanged.changed,
  });
}
