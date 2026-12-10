import { prisma } from "./db";
import { generateOtp, sha256 } from "./crypto";
import { sendSms } from "./sms";
import { faNum, normalizePhone, toEnDigits } from "./fa";
import { OTP_EXPIRE_MINUTES, OTP_MAX_ATTEMPTS, APP_NAME } from "./constants";

/**
 * OTP پیامکی برای ورود درمانگر — نرخ‌محدود، هش‌شده، منقضی‌شونده
 */

const OTP_SEND_LIMIT_PER_HOUR = 10;

export async function requestOtp(rawPhone: string, ip: string) {
  const phone = normalizePhone(rawPhone);
  if (!phone) return { error: "شماره موبایل معتبر نیست (۰۹xxxxxxxxx)" as const };

  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await prisma.otpCode.count({
    where: { phone, createdAt: { gte: hourAgo } },
  });
  if (recent >= OTP_SEND_LIMIT_PER_HOUR) {
    return { error: "تعداد درخواست زیاد است؛ کمی بعد دوباره تلاش کنید." as const };
  }

  const code = generateOtp();
  await prisma.otpCode.create({
    data: {
      phone,
      codeHash: sha256(code),
      expiresAt: new Date(Date.now() + OTP_EXPIRE_MINUTES * 60 * 1000),
    },
  });
  const sent = await sendSms(
    phone,
    `${APP_NAME} — کد ورود شما: ${faNum(code)}\nاین کد ${faNum(OTP_EXPIRE_MINUTES)} دقیقه اعتبار دارد.`,
  );
  return {
    ok: true as const,
    provider: sent.provider,
    // فقط در حالت توسعه (ارائه‌دهنده console) کد برای تست برگردانده می‌شود
    devCode: sent.provider === "console" ? code : undefined,
  };
}

export async function verifyOtp(rawPhone: string, rawCode: string) {
  const phone = normalizePhone(rawPhone);
  // کد هم می‌تواند با کیبورد فارسی (ارقام فارسی) وارد شود
  const code = toEnDigits(rawCode).replace(/\D/g, "");
  if (!phone) return { error: "شماره موبایل معتبر نیست" as const };
  if (!code || code.length !== 6) return { error: "کد وارد شده معتبر نیست" as const };

  const rec = await prisma.otpCode.findFirst({
    where: { phone, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!rec) return { error: "کدی برای این شماره یافت نشد؛ دوباره درخواست کنید." as const };
  if (rec.expiresAt < new Date()) {
    return { error: "کد منقضی شده است؛ دوباره درخواست کنید." as const };
  }
  if (rec.attempts >= OTP_MAX_ATTEMPTS) {
    return { error: "تعداد تلاش‌های ناموفق زیاد است؛ کد جدید بگیرید." as const };
  }
  if (rec.codeHash !== sha256(code)) {
    await prisma.otpCode.update({
      where: { id: rec.id },
      data: { attempts: { increment: 1 } },
    });
    return { error: "کد نادرست است." as const };
  }
  await prisma.otpCode.update({
    where: { id: rec.id },
    data: { consumedAt: new Date() },
  });

  const therapist = await prisma.therapist.upsert({
    where: { phone },
    update: {},
    create: { phone },
  });
  return { ok: true as const, therapist };
}
