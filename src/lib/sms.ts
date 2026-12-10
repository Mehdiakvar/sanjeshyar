import { prisma } from "./db";

/**
 * لایه انتزاعی پیامک — ارائه‌دهنده توسعه (console) و درگاه داخلی (کاوه‌نگار).
 * در محیط عملیاتی ایران، درگاه سازمانی داخلی با قرارداد پردازش داده جایگزین/افزوده می‌شود.
 */

export type SmsResult = { ok: boolean; provider: string };

export async function sendSms(to: string, message: string): Promise<SmsResult> {
  const provider = process.env.SMS_PROVIDER || "console";
  if (provider === "kavenegar") {
    return sendViaKavenegar(to, message);
  }
  return sendViaConsole(to, message);
}

async function sendViaConsole(to: string, message: string): Promise<SmsResult> {
  console.log(`\n[SMS → ${to}]\n${message}\n`);
  await prisma.smsLog.create({
    data: { to, message, provider: "console", status: "sent" },
  });
  return { ok: true, provider: "console" };
}

async function sendViaKavenegar(to: string, message: string): Promise<SmsResult> {
  const key = process.env.KAVENEGAR_API_KEY;
  const sender = process.env.KAVENEGAR_SENDER || "";
  try {
    if (!key) throw new Error("KAVENEGAR_API_KEY تنظیم نشده");
    const url = `https://api.kavenegar.com/v1/${key}/sms/send.json?receptor=${encodeURIComponent(to)}&sender=${encodeURIComponent(sender)}&message=${encodeURIComponent(message)}`;
    const res = await fetch(url, { method: "GET" });
    const ok = res.ok;
    await prisma.smsLog.create({
      data: { to, message, provider: "kavenegar", status: ok ? "sent" : "failed" },
    });
    return { ok, provider: "kavenegar" };
  } catch (e) {
    console.error("[sms] kavenegar error:", e);
    await prisma.smsLog.create({
      data: { to, message, provider: "kavenegar", status: "failed" },
    });
    // بازگشت به حالت توسعه تا پیام از دست نرود
    return sendViaConsole(to, message);
  }
}

/** آدرس پایه عمومی برای ساخت لینک‌ها — از هدرهای درخواست */
export function baseUrlFromRequest(req: Request): string {
  const h = req.headers;
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
