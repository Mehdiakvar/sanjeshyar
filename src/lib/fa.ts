/**
 * ابزارهای عدد فارسی و نرمال‌سازی ورودی
 */

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** تبدیل ارقام لاتین به فارسی (با صفرِ ابتدایی اختیاری) */
export function faNum(input: string | number, pad?: number): string {
  let s = String(input);
  if (pad) s = s.padStart(pad, "0");
  return s.replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

/** تبدیل ارقام فارسی/عربی به لاتین */
export function toEnDigits(input: string): string {
  return String(input)
    .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

/** نرمال‌سازی شماره موبایل ایران به قالب 09xxxxxxxxx؛ نامعتبر → null
 *  قالب‌های پذیرفته‌شده: ۰۹۱۲… (ارقام فارسی) ، 0912… ، +98912… ، 0098912… ، 98912… ، 912… (بدون صفر ابتدایی)
 */
export function normalizePhone(input: string): string | null {
  let p = toEnDigits(String(input)).replace(/[\s\-()._]/g, "");
  if (p.startsWith("+98")) p = "0" + p.slice(3);
  else if (p.startsWith("0098")) p = "0" + p.slice(4);
  else if (p.startsWith("98") && p.length === 12) p = "0" + p.slice(2);
  else if (/^9\d{9}$/.test(p)) p = "0" + p; // بدون صفر ابتدایی
  return /^09\d{9}$/.test(p) ? p : null;
}

/** نمایش نیمه‌ماسک شماره برای لاگ‌ها و صندوق پیامک توسعه */
export function maskPhone(phone: string): string {
  if (!phone) return "";
  return phone.slice(0, 4) + "***" + phone.slice(-3);
}
