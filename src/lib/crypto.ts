import crypto from "crypto";

/**
 * رمزنگاری داده‌های شناسایی‌کننده در حالت سکون (at rest) — AES-256-GCM
 * و تولید توکن‌های امن برای لینک مراجعان.
 */

const DEV_KEY = "sanjeshyar-dev-only-key-change-me-32bytes!!"; // فقط محیط توسعه
const KEY = (() => {
  const provided = process.env.APP_ENCRYPTION_KEY?.trim().replace(/^["']|["']$/g, "");
  // حالت ۱: کلید hex ۶۴ کاراکتری (خروجی openssl rand -hex 32) — مستقیم استفاده می‌شود
  if (provided && /^[0-9a-fA-F]{64}$/.test(provided)) return Buffer.from(provided, "hex");
  // حالت ۲: هر رشته قوی ≥۳۲ کاراکتر (مثل مقدار base64 که Render خودکار می‌سازد)
  // → با sha256 به کلید ۳۲ بایتی مشتق می‌شود؛ مستندسازی مقدار در مخزن کد مشکلی ندارد.
  if (provided && provided.length >= 32) {
    return crypto.createHash("sha256").update(provided, "utf8").digest();
  }
  // در نبود کلید معتبر، کلید توسعه‌ای (هشدار در لاگ)
  if (process.env.NODE_ENV === "production") {
    console.error("[security] APP_ENCRYPTION_KEY تنظیم نشده — از کلید توسعه‌ای استفاده می‌شود!");
  }
  return Buffer.from(DEV_KEY.padEnd(32, "!").slice(0, 32), "utf8");
})();

export function encryptField(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", KEY, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return "v1." + Buffer.concat([iv, tag, enc]).toString("base64url");
}

export function decryptField(payload: string): string | null {
  try {
    if (!payload.startsWith("v1.")) return null;
    const raw = Buffer.from(payload.slice(3), "base64url");
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const ct = raw.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", KEY, iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(ct), decipher.final()]);
    return dec.toString("utf8");
  } catch {
    return null;
  }
}

export function sha256(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

/** توکن یک‌بارمصرف برای لینک مراجع — ۱۴۴ بیت آنتروپی */
export function generateToken(bytes = 18): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

/** کد OTP شش‌رقمی بدون صفر ابتدایی */
export function generateOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

const PSEUDO_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // بدون کاراکتر‌های مبهم

/** شناسه داخلی ناشناس مراجع، مثل SY-7K3M9 */
export function generatePseudonym(prefix = "SY"): string {
  let s = "";
  for (let i = 0; i < 6; i++) {
    s += PSEUDO_CHARS[crypto.randomInt(0, PSEUDO_CHARS.length)];
  }
  return `${prefix}-${s}`;
}

/** کلید یکسان برای فرم‌های یک بسته سنجش (یک پیامک، چند فرم) */
export function generateBundleKey(): string {
  return crypto.randomBytes(8).toString("hex");
}
