/**
 * بررسی رندر صفحات نسخهٔ ۲ روی محیط آنلاین (UI-level، فراتر از API تست‌های اصلی)
 * نسخهٔ ۲.۱: نمای تب‌دار پرونده + جدایی حالت نمایش/ویرایش فرم پذیرش (ویزارد گام‌به‌گام)
 * نسخهٔ ۲.۲: بهبود UX بر اساس ارزیابی تخصصی — یادآور پذیرش، ارسال سریع، اقدامات مدیریتی تاشو، کاشی‌های فیلترپذیر
 * اجرا: BASE_URL=https://sanjeshyar.onrender.com node scripts/live-page-check.mjs
 */
const BASE = process.env.BASE_URL || "http://localhost:3000";

const phone = "0938" + String(Math.floor(1000000 + Math.random() * 8999999));
let passed = 0, failed = 0;
const failures = [];
function check(name, cond, detail = "") {
  if (cond) { passed++; console.log(`  ✓ ${name}`); }
  else { failed++; failures.push(name + (detail ? " — " + detail : "")); console.log(`  ✗ ${name}${detail ? " — " + detail : ""}`); }
}

const cookie = { value: "" };
async function call(path, opts = {}) {
  const headers = { "content-type": "application/json", ...(opts.headers || {}) };
  if (cookie.value) headers.cookie = cookie.value;
  const res = await fetch(BASE + path, { ...opts, headers, redirect: "manual" });
  const sc = res.headers.get("set-cookie");
  if (sc) cookie.value = sc.split(";")[0].trim();
  return res;
}

// ۱) ورود OTP
{
  const r1 = await call("/api/auth/request-otp", { method: "POST", body: JSON.stringify({ phone }) });
  const devCode = (await r1.json()).devCode;
  const r2 = await call("/api/auth/verify-otp", { method: "POST", body: JSON.stringify({ phone, code: devCode }) });
  check("ورود OTP روی محیط هدف", r2.status === 200, `status=${r2.status}`);
}

// ۲) تکمیل پروفایل (گیت قبل از ایجاد مراجع)
{
  const r = await call("/api/profile", {
    method: "POST",
    body: JSON.stringify({
      fullName: "دکتر تست UI زنده",
      specialty: "روان‌شناس بالینی",
      licenseNo: "UI-0001",
      timezone: "Asia/Tehran",
      acceptTerms: true,
      defaultInstruments: ["PHQ9", "GAD7"],
    }),
  });
  check("تکمیل پروفایل و پذیرش شرایط", r.status === 200);
}

// ۳) ایجاد مراجع
let clientId = null;
{
  const r = await call("/api/clients", { method: "POST", body: JSON.stringify({ displayName: "مراجع تست UI زنده", phone: "09350001122" }) });
  const b = await r.json();
  clientId = b?.client?.id ?? null;
  check("ایجاد مراجع", Boolean(clientId));
}

// ۴) صفحهٔ پرونده — نمای تب‌دار + بهبودهای UX نسخهٔ ۲.۲
{
  const r = await call(`/clients/${clientId}`);
  const html = await r.text();
  check("صفحهٔ پرونده ۲۰۰", r.status === 200);
  check("دکمهٔ «فرم پذیرش» در پرونده", html.includes("فرم پذیرش"));
  check("دکمهٔ «یادداشت‌های جلسه» در پرونده", html.includes("یادداشت‌های جلسه"));
  check("نوار تب‌ها: «خلاصهٔ جلسه»", html.includes("خلاصهٔ جلسه"));
  check("نوار تب‌ها: «تاریخچه و تفسیر»", html.includes("تاریخچه و تفسیر"));
  check("نوار تب‌ها: «ارسال و زمان‌بندی»", html.includes("ارسال و زمان‌بندی"));
  check("کاشی «هشدارهای باز»", html.includes("هشدارهای باز"));
  check("بدون ریسک → نوار قرمز فعلاً نیست", !html.includes("پروندهٔ پرخطر"));
  // ۲.۲ — یادآور پذیرش ناقص (مراجع تازه‌ساخت پذیرش ندارد)
  check("۲.۲: یادآور «تکمیل فرم پذیرش» برای پذیرش ناقص", html.includes("تکمیل فرم پذیرش"));
  // ۲.۲ — ارسال سریع بستهٔ پیش‌فرض در سربرگ
  check("۲.۲: دکمهٔ ارسال سریع بستهٔ پیش‌فرض", html.includes("ارسال بستهٔ پیش‌فرض"));
  // ۲.۲ — اقدام مخرب در بخش تاشو
  check("۲.۲: بخش تاشوی «اقدامات مدیریتی»", html.includes("اقدامات مدیریتی"));
}

// ۵) فرم پذیرشِ خالی → ریدایرکت به حالت ویرایش (ویزارد)
{
  const r = await call(`/clients/${clientId}/intake`);
  const loc = r.headers.get("location") ?? "";
  check("پذیرش خالی → ریدایرکت به /intake/edit", (r.status === 307 || r.status === 308) && loc.includes("/intake/edit"), `status=${r.status} loc=${loc}`);

  const r2 = await call(`/clients/${clientId}/intake/edit`);
  const html = await r2.text();
  check("صفحهٔ ویرایش فرم پذیرش ۲۰۰", r2.status === 200);
  check("گام ۱ ویزارد: «شکایت اصلی»", html.includes("شکایت اصلی"));
  check("گام ۱ ویزارد: «شرح حال فعلی»", html.includes("شرح حال فعلی"));
  check("نوار گام‌ها (Stepper) رندر می‌شود", html.includes("گام ۱ از ۶"));
  check("دکمهٔ «گام بعد» در نوار پایین", html.includes("گام بعد"));
  // ویزارد فقط گام فعال را رندر می‌کند → گزینه‌های گام‌های بعدی هنوز در DOM نیستند
  check("ویزارد: گزینه‌های MSE فقط در گام ۲ (فعلاً در DOM نیست)", !html.includes("ظاهر و آراستگی"));
  check("ویزارد: گزینه‌های C-SSRS فقط در گام ۲ (فعلاً در DOM نیست)", !html.includes("غیرفعال (Passive)"));
}

// ۶) صفحهٔ یادداشت‌ها (SSR)
{
  const r = await call(`/clients/${clientId}/notes`);
  const html = await r.text();
  check("صفحهٔ یادداشت‌ها ۲۰۰", r.status === 200);
  check("انتخاب قالب یادداشت رندر می‌شود", html.includes("قالب") && html.includes("SOAP"));
}

// ۷) ثبت پذیرش پرخطر → نمای سند + نوار قرمز در پرونده (SSR)
{
  const r = await call(`/api/clients/${clientId}/intake`, {
    method: "PUT",
    body: JSON.stringify({
      data: {
        cc: "بررسی UI", hpi: {}, risk: { overall: "high", siLevel: "active_plan", hiLevel: "none", nssi: "none" },
        mse: {}, history: {}, substances: {}, dx: { primaryCode: null, differential: [] },
      },
    }),
  });
  check("ثبت پذیرش پرخطر (API)", r.status === 200, `status=${r.status}`);

  // ۷الف) حالت نمایش: سند بالینی
  const rv = await call(`/clients/${clientId}/intake`);
  const vh = await rv.text();
  check("حالت نمایش فرم پذیرش ۲۰۰ (سند)", rv.status === 200, `status=${rv.status}`);
  check("سربرگ «سند ارزیابی بالینی»", vh.includes("سند ارزیابی بالینی"));
  check("متن شکایت اصلی در سند", vh.includes("بررسی UI"));
  check("دکمهٔ «ویرایش فرم» در حالت نمایش", vh.includes("ویرایش فرم"));
  check("چیپ سطح C-SSRS انتخاب‌شده در سند", vh.includes("فعال با برنامه"));
  check("پرچم قرمز در سند فرم پذیرش", vh.includes("پرچم قرمز ریسک روی این پرونده فعال است"));
  check("حالت نمایش فاقد نوار ذخیرهٔ ویزارد است", !vh.includes("ذخیرهٔ فرم پذیرش"));

  // ۷ب) حالت ویرایش همچنان در دسترس است
  const re = await call(`/clients/${clientId}/intake/edit`);
  const eh = await re.text();
  check("حالت ویرایش پس از ذخیره ۲۰۰", re.status === 200);
  check("عنوان «ویرایش فرم پذیرش»", eh.includes("ویرایش فرم پذیرش"));
  check("دکمهٔ «مشاهدهٔ سند» در حالت ویرایش", eh.includes("مشاهدهٔ سند"));

  // ۷پ) نوار قرمز پرونده
  const r2 = await call(`/clients/${clientId}`);
  const html = await r2.text();
  check("نوار قرمز «پروندهٔ پرخطر» در پرونده", html.includes("پروندهٔ پرخطر"));
  check("لینک «بازنگری ارزیابی ریسک» به ویرایش", html.includes("بازنگری ارزیابی ریسک"));
}

// ۸) جستجوی تشخیص با نشست (کد ICD-11 و نام فارسی)
{
  const r = await call(`/api/dx?q=6A70`);
  const b = await r.json();
  const hit = (b?.results ?? []).some((d) => (d.icd11 ?? "").startsWith("6A70"));
  check("جستجوی تشخیص با کد ICD-11 (6A70)", r.status === 200 && hit, JSON.stringify(b).slice(0, 80));
  const r2 = await call(`/api/dx?q=افسردگی`);
  const b2 = await r2.json();
  check("جستجوی تشخیص با نام فارسی", (b2?.results ?? []).length > 0);
}

// ۹) بهبودهای UX نسخهٔ ۲.۲ — کاشی‌های آماری فیلترپذیر و صفحهٔ هشدارها
{
  const rc = await call("/caseload");
  const hc = await rc.text();
  check("صفحهٔ نمای کل ۲۰۰", rc.status === 200);
  check("۲.۲: کاشی آماری پیوند فیلتر «نیازمند توجه»", hc.includes("/caseload?filter=attention"));
  check("۲.۲: کاشی آماری پیوند فیلتر «در حال بهبود»", hc.includes("/caseload?filter=improving"));
  check("۲.۲: نمای کل با فیلتر URL (۲۰۰)", (await call("/caseload?filter=attention")).status === 200);

  const ra = await call("/alerts");
  check("۲.۲: صفحهٔ هشدارها ۲۰۰", ra.status === 200);

  const rp = await call(`/clients/${clientId}/report`);
  check("۲.۲: صفحهٔ گزارش روند ۲۰۰", rp.status === 200);
}

console.log("──────────────────────────────");
if (failed > 0) { console.log("شکست‌ها:"); failures.forEach((f) => console.log("  •", f)); }
console.log(`نتیجه: ${passed} موفق / ${failed} ناموفق`);
process.exit(failed > 0 ? 1 : 0);
