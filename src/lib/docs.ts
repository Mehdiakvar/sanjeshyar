/**
 * مدیریت پرچم قرمز بالینی (Red Flag) — مشترک بین فرم پذیرش و یادداشت‌ها
 * فعال‌سازی/غیرفعال‌سازی پرچم + هم‌گام‌سازی با سامانه هشدار (type=safety, severity=critical)
 */

import { prisma } from "./db";
import { faNum } from "./fa";

const RED_FLAG_ALERT_META = { source: "red_flag" } as const;

/**
 * وضعیت پرچم قرمز مراجع را تنظیم می‌کند.
 * flag=true  → ستون Client + ساخت هشدار ایمنی بحرانی (در صورت نبود هشدار باز هم‌ارز)
 * flag=false → پایین‌آوردن پرچم + بستن هشدارهای بازِ منشأ پرچم قرمز
 */
export async function setRedFlag(input: {
  clientId: string;
  flag: boolean;
  reason?: string | null;
  ip?: string | null;
  therapistId?: string;
}): Promise<{ changed: boolean }> {
  const client = await prisma.client.findUnique({ where: { id: input.clientId } });
  if (!client) return { changed: false };

  if (input.flag) {
    const reason = (input.reason ?? "ریسک بالا — ارزیابی بالینی").slice(0, 500);
    // جلوگیری از هشدار تکراری: هشدار بازِ منشأ red_flag وجود دارد؟
    const open = await prisma.alert.findMany({
      where: { clientId: input.clientId, type: "safety", status: "open" },
    });
    const exists = open.some(
      (a) => (a.meta as { source?: string } | null)?.source === "red_flag"
    );
    if (!exists) {
      await prisma.alert.create({
        data: {
          clientId: input.clientId,
          type: "safety",
          severity: "critical",
          message: `پرچم قرمز پرونده فعال شد — ${reason}`,
          meta: { ...RED_FLAG_ALERT_META, reason } as never,
        },
      });
    } else {
      // به‌روزرسانی دلیل روی هشدار باز موجود
      const target = open.find(
        (a) => (a.meta as { source?: string } | null)?.source === "red_flag"
      );
      if (target && target.message !== `پرچم قرمز پرونده فعال شد — ${reason}`) {
        await prisma.alert.update({
          where: { id: target.id },
          data: { message: `پرچم قرمز پرونده فعال شد — ${reason}`, meta: { ...RED_FLAG_ALERT_META, reason } as never },
        });
      }
    }
    const changed =
      !client.redFlag || client.redFlagNote !== reason || !client.redFlagAt;
    if (changed) {
      await prisma.client.update({
        where: { id: input.clientId },
        data: { redFlag: true, redFlagNote: reason, redFlagAt: new Date() },
      });
    }
    return { changed };
  }

  // پایین‌آمدن پرچم
  const openRedFlagAlerts = await prisma.alert.findMany({
    where: { clientId: input.clientId, type: "safety", status: "open" },
  });
  for (const a of openRedFlagAlerts) {
    if ((a.meta as { source?: string } | null)?.source === "red_flag") {
      await prisma.alert.update({
        where: { id: a.id },
        data: { status: "resolved", resolvedAt: new Date(), message: `${a.message} (پایان پرچم قرمز — ${faNum(new Date().getFullYear())})` },
      });
    }
  }
  if (client.redFlag) {
    await prisma.client.update({
      where: { id: input.clientId },
      data: { redFlag: false, redFlagNote: null },
    });
    return { changed: true };
  }
  return { changed: false };
}

/** شمارش مراجعان با پرچم قرمز برای داشبورد (اختیاری) */
export async function countRedFlagClients(therapistId: string): Promise<number> {
  return prisma.client.count({ where: { therapistId, redFlag: true, status: { not: "erased" } } });
}
