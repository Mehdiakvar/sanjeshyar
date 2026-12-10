import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentTherapist } from "@/lib/session";
import { maskPhone } from "@/lib/fa";
import { logAudit } from "@/lib/audit";
import { jDateTime } from "@/lib/jalali";

/**
 * GET /api/dev/sms — صندوق پیامک محیط توسعه
 * فقط وقتی ارائه‌دهنده پیامک «console» است فعال است؛ برای اتصال درگاه واقعی
 * (کاوه‌نگار یا هر درگاه داخلی) باید حذف یا غیرفعال شود.
 */
export async function GET() {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  if (process.env.SMS_PROVIDER !== "console") {
    return NextResponse.json({ error: "صندوق پیامک توسعه فعال نیست" }, { status: 404 });
  }
  const logs = await prisma.smsLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "sms_outbox_view",
    entity: "SmsLog",
    meta: { count: logs.length },
  });
  return NextResponse.json({
    ok: true,
    messages: logs.map((m) => ({
      id: m.id,
      to: maskPhone(m.to),
      message: m.message,
      createdAtFa: jDateTime(m.createdAt),
      provider: m.provider,
    })),
  });
}
