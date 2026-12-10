import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentTherapist } from "@/lib/session";
import { generateToken, sha256 } from "@/lib/crypto";
import { sendSms, baseUrlFromRequest } from "@/lib/sms";
import { decryptField } from "@/lib/crypto";
import { logAudit } from "@/lib/audit";
import { faNum } from "@/lib/fa";
import { TOKEN_DEFAULT_EXPIRY_HOURS } from "@/lib/constants";

/**
 * POST /api/scheduler/run — زمان‌بند دوره‌ای (بخش ۱۰ PRD)
 * فعال‌کردن بسته‌های سنجش سررسیده طبق Schedule + یادآوری فرم‌های معوق.
 * در عملیاتی با cron و هدر X-Cron-Secret فراخوانی می‌شود؛ در توسعه از داشبورد هم قابل اجراست.
 */
export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  const isCron = Boolean(process.env.CRON_SECRET && secret === process.env.CRON_SECRET);
  let therapistId: string | null = null;
  if (!isCron) {
    const t = await getCurrentTherapist();
    if (!t) return NextResponse.json({ error: "دسترسی ندارید" }, { status: 401 });
    therapistId = t.id;
  }

  const origin = baseUrlFromRequest(req);
  const now = new Date();
  const due = await prisma.schedule.findMany({
    where: { active: true, nextDueAt: { lte: now, not: null } },
    include: { client: true, instrument: true },
    take: 50,
  });

  let sent = 0;
  for (const s of due) {
    if (therapistId && s.client.therapistId !== therapistId) continue; // ایزوله‌سازی (AC5)
    if (s.client.status !== "active") continue;

    const token = generateToken();
    await prisma.assessment.create({
      data: {
        clientId: s.clientId,
        instrumentId: s.instrumentId,
        assignedBy: s.client.therapistId,
        bundleKey: `sched-${token.slice(0, 8)}`,
        status: "sent",
        accessTokenHash: sha256(token),
        tokenExpiresAt: new Date(now.getTime() + TOKEN_DEFAULT_EXPIRY_HOURS * 3600 * 1000),
        scheduledAt: s.nextDueAt,
        sentAt: now,
      },
    });
    const phone = s.client.phoneEncrypted ? decryptField(s.client.phoneEncrypted) ?? "" : "";
    if (phone) {
      await sendSms(
        phone,
        `فرم سنجش ${s.instrument.titleFa} شما آماده است (حدود ${faNum(s.instrument.estMinutes)} دقیقه):\n${origin}/assess/${token}`
      );
    }
    await prisma.schedule.update({ where: { id: s.id }, data: { lastRunAt: now, nextDueAt: null } });
    sent += 1;
  }

  await logAudit({
    actorId: therapistId ?? "system",
    actorRole: therapistId ? "therapist" : "system",
    action: "scheduler_run",
    entity: "Schedule",
    meta: { due: due.length, sent },
  });
  return NextResponse.json({ ok: true, due: due.length, sent });
}
