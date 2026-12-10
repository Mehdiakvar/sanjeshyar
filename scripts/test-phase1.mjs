/**
 * تست فاز ۱ — عمق بالینی (بخش ۱۲ PRD)
 * پوشش: موتور RCI کامل + قوانین هشدار پیکربندی‌پذیر + کتابخانه/گیت مجوز +
 * پیش‌نویس تفسیر + گزارش PDF + سوپرویژن/ناشناس‌سازی.
 * نکته: نمره خام به مراجع نمایش داده نمی‌شود؛ assertions نمره از API خلاصه درمانگر خوانده می‌شود.
 * اجرا: node scripts/test-phase1.mjs  (سرور روی :3000 در حال اجرا باشد)
 */
const BASE = "http://localhost:3000";

const phone = "0937" + String(Math.floor(1000000 + Math.random() * 8999999));

let passed = 0;
let failed = 0;
const failures = [];

function check(name, cond, detail = "") {
  if (cond) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failed += 1;
    failures.push(`${name}${detail ? " — " + detail : ""}`);
    console.log(`  ✗ ${name}${detail ? " — " + detail : ""}`);
  }
}

class Jar {
  constructor() {
    this.cookie = "";
  }
  async call(path, opts = {}) {
    const headers = { "content-type": "application/json", ...(opts.headers || {}) };
    if (this.cookie) headers.cookie = this.cookie;
    const res = await fetch(BASE + path, { ...opts, headers, redirect: "manual" });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      const [pair] = setCookie.split(";");
      this.cookie = pair.trim();
    }
    let body = null;
    try {
      body = await res.json();
    } catch {
      /* بدون JSON */
    }
    return { status: res.status, body };
  }
  async raw(path, opts = {}) {
    const headers = { ...(opts.headers || {}) };
    if (this.cookie) headers.cookie = this.cookie;
    const res = await fetch(BASE + path, { ...opts, headers, redirect: "manual" });
    return { status: res.status, headers: res.headers, bytes: Buffer.from(await res.arrayBuffer()) };
  }
}

async function login(phone) {
  const jar = new Jar();
  const r1 = await jar.call("/api/auth/request-otp", { method: "POST", body: JSON.stringify({ phone }) });
  if (!r1.body?.ok) throw new Error("request-otp ناموفق");
  const r2 = await jar.call("/api/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify({ phone, code: r1.body.devCode }),
  });
  if (!r2.body?.ok) throw new Error("verify-otp ناموفق");
  return { jar };
}

async function profile(jar, extra = {}) {
  const r = await jar.call("/api/profile", {
    method: "POST",
    body: JSON.stringify({
      fullName: "دکتر تست فاز یک",
      specialty: "روان‌شناس بالینی",
      licenseNo: "P1-0001",
      timezone: "Asia/Tehran",
      acceptTerms: true,
      defaultInstruments: ["PHQ9", "GAD7"],
      ...extra,
    }),
  });
  return r.body?.ok === true;
}

async function createClient(jar, name, phone) {
  const r = await jar.call("/api/clients", {
    method: "POST",
    body: JSON.stringify({ displayName: name, phone }),
  });
  return r.body?.client?.id ?? null;
}

/** ارسال یک مقیاس و بازگرداندن توکن فرم */
async function sendOne(jar, clientId, code) {
  const r = await jar.call("/api/assessments", {
    method: "POST",
    body: JSON.stringify({ clientId, instrumentCodes: [code] }),
  });
  return r;
}

/** تکمیل فرم با آرایه مقادیر (به‌ترتیب آیتم‌ها)؛ نمره از دید مراجع پنهان است */
async function completeOne(jar, clientId, code, values) {
  const sr = await sendOne(jar, clientId, code);
  const token = sr.body?.link?.split("/assess/")[1];
  const g = await jar.call(`/api/assess/${token}`);
  if (g.body?.state !== "ready") return { ok: false, state: g.body?.state };
  await jar.call(`/api/assess/${token}/consent`, { method: "POST", body: "{}" });
  const items = g.body.items.map((i) => i.id);
  const sub = await jar.call(`/api/assess/${token}/responses`, {
    method: "POST",
    body: JSON.stringify({ answers: items.map((id, idx) => ({ itemId: id, value: values[idx] })) }),
  });
  return { ok: sub.status === 200, body: sub.body };
}

/** آخرین نمره مقیاس از دید درمانگر */
async function latestOf(jar, clientId, code) {
  const r = await jar.call(`/api/clients/${clientId}/summary`);
  const tr = (r.body?.summary?.trends ?? []).find((t) => t.code === code);
  return tr?.latest ?? null;
}

async function alertsFor(jar, clientId, type) {
  const r = await jar.call(`/api/alerts?status=open`);
  return (r.body?.alerts ?? []).filter((a) => a.clientId === clientId && a.type === type);
}

async function summary(jar, clientId) {
  const r = await jar.call(`/api/clients/${clientId}/summary`);
  return r.body?.summary;
}

// ─── شروع ────────────────────────────────────────────────────────────────────
console.log("راه‌اندازی — ورود درمانگر تست فاز ۱");
const { jar } = await login(phone);
check("ورود OTP (کد روی صفحه در حالت توسعه)", true);
check(
  "پروفایل با قوانین هشدار سفارشی (N=۳)",
  await profile(jar, { alertSettings: { rciCutoff: 1.96, noProgressSessions: 3, dropoutDrop: 5 } })
);

console.log("کتابخانه آزمون‌ها و گیت مجوز (۹.۴)");
{
  const r = await jar.call("/api/instruments");
  const byCode = Object.fromEntries((r.body?.instruments ?? []).map((i) => [i.code, i]));
  check("آزمون‌های جدید فعال: WHO5 / ISI / WSAS", Boolean(byCode.WHO5?.active && byCode.ISI?.active && byCode.WSAS?.active));
  check("BDI-II تجاری در کتابخانه وجود دارد", Boolean(byCode.BDI2));
  check("BDI-II قفل است (active=false)", byCode.BDI2?.active === false, `active=${byCode.BDI2?.active}`);
  check("BDI-II آیتمی ندارد (بدون افشای محتوای تجاری)", (byCode.BDI2?.itemCount ?? -1) === 0);
}

const c1 = await createClient(jar, "مراجع تستی فاز یک", "09351119999");
check("ایجاد مراجع ۱", Boolean(c1));

{
  const r = await sendOne(jar, c1, "BDI2");
  check("ارسال آزمون قفل‌شده رد می‌شود", r.status === 400, `status=${r.status}`);
}

console.log("موتور RCI (۶.۲) — PHQ-9: SE_diff=3.39 → آستانه معناداری ≈ 6.65 نمره");
{
  // نوبت ۱: نمره ۵ (مبنا)
  let r = await completeOne(jar, c1, "PHQ9", [1, 1, 1, 1, 1, 0, 0, 0, 0]);
  check("نوبت ۱ ثبت شد", r.ok);
  check("نمره خام به مراجع نمایش داده نمی‌شود (حذف raw از پاسخ)", r.body && !("raw" in r.body));
  check("نوبت ۱ نمره ۵ (از دید درمانگر)", (await latestOf(jar, c1, "PHQ9"))?.raw === 5);

  // نوبت ۲: نمره ۱۱ → Δ=۶ → RCI=1.77 < 1.96 → نباید هشدار بدهد (قاعده قدیمی ۵+ می‌داد)
  r = await completeOne(jar, c1, "PHQ9", [2, 2, 2, 2, 1, 1, 1, 0, 0]);
  check("نوبت ۲ ثبت شد", r.ok);
  check("نوبت ۲ نمره ۱۱ (Δ=۶)", (await latestOf(jar, c1, "PHQ9"))?.raw === 11);
  const det = await alertsFor(jar, c1, "deterioration");
  check("Δ=۶ زیر RCI → بدون هشدار بدتر شدن (رفتار جدید موتور)", det.length === 0, `count=${det.length}`);

  const s = await summary(jar, c1);
  const hist = s?.history ?? [];
  const last = hist.find((h) => h.instrumentCode === "PHQ9" && h.raw === 11);
  check(
    "RCI محاسبه و ذخیره شد (≈۱٫۷۷) و reliableChange=false",
    last && Math.abs((last.rci ?? 0) - 1.768) < 0.05 && last.reliableChange === false,
    `rci=${last?.rci}`
  );

  // نوبت ۳: نمره ۱۳، بدون پیشرفت نسبت به مبنا → با N=۳ درمانگر همین‌جا هشدار می‌آید
  r = await completeOne(jar, c1, "PHQ9", [2, 2, 2, 2, 2, 2, 1, 0, 0]);
  check("نوبت ۳ ثبت شد", r.ok);
  check("نوبت ۳ نمره ۱۳", (await latestOf(jar, c1, "PHQ9"))?.raw === 13);
  const np = await alertsFor(jar, c1, "no_progress");
  check(
    "هشدار «نبود پیشرفت» با N=۳ درمانگر زودتر از پیش‌فرض صادر شد (۶.۳)",
    np.length === 1 && (np[0].message ?? "").includes("۳"),
    `count=${np.length}`
  );

  // نوبت ۴: نمره ۲۰ → Δ=۷ → RCI=2.06 ≥ 1.96 → هشدار با ذکر RCI
  r = await completeOne(jar, c1, "PHQ9", [3, 3, 3, 3, 3, 3, 2, 0, 0]);
  check("نوبت ۴ ثبت شد", r.ok);
  check("نوبت ۴ نمره ۲۰ (Δ=۷)", (await latestOf(jar, c1, "PHQ9"))?.raw === 20);
  const det2 = await alertsFor(jar, c1, "deterioration");
  check(
    "Δ=۷ بالای RCI → هشدار بدتر شدن با ذکر RCI صادر شد",
    det2.length === 1 && (det2[0].message ?? "").includes("RCI"),
    det2[0]?.message?.slice(0, 60)
  );
  const lastHist = (await summary(jar, c1)).history.find((h) => h.instrumentCode === "PHQ9" && h.raw === 20);
  check(
    "RCI نوبت ۴ ≈ ۲٫۰۶ و reliableChange=true",
    lastHist && Math.abs((lastHist.rci ?? 0) - 2.063) < 0.05 && lastHist.reliableChange === true,
    `rci=${lastHist?.rci}`
  );
}

console.log("جهت‌آگاهی هشدار — WHO-5 (بیشتر=بهتر): افت معنادار = بدتر شدن، نه ریسک ترک");
{
  let r = await completeOne(jar, c1, "WHO5", [4, 4, 4, 4, 4]);
  check("WHO-5 نوبت ۱ ثبت شد", r.ok);
  check("WHO-5 نوبت ۱ نمره ۲۰", (await latestOf(jar, c1, "WHO5"))?.raw === 20);
  r = await completeOne(jar, c1, "WHO5", [2, 2, 2, 2, 2]);
  check("WHO-5 نوبت ۲ ثبت شد", r.ok);
  check("WHO-5 نوبت ۲ نمره ۱۰ (افت ۱۰)", (await latestOf(jar, c1, "WHO5"))?.raw === 10);
  const det = await alertsFor(jar, c1, "deterioration");
  const who5Det = det.filter((a) => (a.message ?? "").includes("WHO-5"));
  check("افت معنادار WHO-5 → هشدار بدتر شدن (RCI=−۳٫۶۵)", who5Det.length === 1, `count=${who5Det.length}`);
  const dr = await alertsFor(jar, c1, "dropout_risk");
  check("سنجه رفاه ≠ اتحاد → هشدار ترک درمان داده نمی‌شود", dr.every((a) => !(a.message ?? "").includes("WHO-5")));
}

console.log("پیش‌نویس تفسیر آزمون تخصصی (۴.۶) — ISI");
{
  const r = await completeOne(jar, c1, "ISI", [2, 2, 2, 3, 2, 2, 1]);
  check("ISI تکمیل شد", r.ok);
  check("ISI نمره ۱۴ (باند زیرآستانه)", (await latestOf(jar, c1, "ISI"))?.raw === 14);
  const s = await summary(jar, c1);
  const drafts = s?.interpretationDrafts ?? [];
  check("پیش‌نویس تفسیر ذخیره شد (فقط آزمون تخصصی)", drafts.length === 1 && drafts[0].instrumentCode === "ISI", `count=${drafts.length}`);
  check(
    "پیش‌نویس شامل نمره/باند و سلب مسئولیت است",
    (drafts[0]?.draft ?? "").includes("پیش‌نویس تفسیر") && (drafts[0]?.draft ?? "").includes("تشخیص نیست")
  );
  check("مقیاس دوره‌ای (PHQ9) پیش‌نویس نمی‌گیرد", drafts.every((d) => d.instrumentCode !== "PHQ9"));
}

console.log("گزارش‌ها (۷.۳ و ۷.۴) — صفحه، ناشناس‌سازی و PDF");
{
  const sup = await jar.raw(`/clients/${c1}/report?type=supervision&anon=1`);
  const supTxt = sup.bytes.toString("utf-8");
  check("صفحه گزارش سوپرویژن باز می‌شود", sup.status === 200);
  check("نسخه ناشناس: نام مراجع در گزارش نیست", !supTxt.includes("مراجع تستی فاز یک"));
  check("نسخه ناشناس: جدول نوبت‌ها و RCI موجود است", supTxt.includes("فهرست نوبت‌های سنجش") && supTxt.includes("RCI"));
  check("هشدارها در نسخه سوپرویژن آمده است", supTxt.includes("هشدارها و رویدادهای بالینی"));
  check("پیش‌نویس تفسیر در گزارش سوپرویژن آمده است", supTxt.includes("پیش‌نویس تفسیر آزمون‌های تخصصی"));

  const named = await jar.raw(`/clients/${c1}/report?type=supervision&anon=0`);
  check("نسخه با نام: نام مراجع آمده است", named.bytes.toString("utf-8").includes("مراجع تستی فاز یک"));

  const clientReport = await jar.raw(`/clients/${c1}/report?type=client&anon=0`);
  const clTxt = clientReport.bytes.toString("utf-8");
  check("گزارش قابل‌اشتراک با مراجع باز می‌شود", clientReport.status === 200);
  check(
    "گزارش مراجع: زبان ساده و بدون جدول هشدار",
    clTxt.includes("گزارش پیشرفت") && !clTxt.includes("هشدارها و رویدادهای بالینی")
  );

  const pdf = await jar.raw(`/api/clients/${c1}/report?type=supervision&anon=1&format=pdf`);
  if (pdf.status === 200) {
    check(
      "PDF واقعی تولید شد (Chrome headless) — %PDF و حجم معتبر",
      (pdf.headers.get("content-type") ?? "").includes("application/pdf") &&
        pdf.bytes.subarray(0, 4).toString() === "%PDF" &&
        pdf.bytes.length > 5000,
      `bytes=${pdf.bytes.length}`
    );
  } else {
    check(`PDF در دسترس نیست (status=${pdf.status})`, false);
  }
}

console.log("قوانین پیکربندی‌پذیر (۶.۳) — غیرفعال‌کردن توسط درمانگر + گیر ایمنی");
{
  const c2 = await createClient(jar, "مراجع دوم فاز یک", "09352228888");
  // تلاش برای غیرفعال‌کردن همه انواع هشدار از جمله safety
  const p1 = await jar.call("/api/profile", {
    method: "PATCH",
    body: JSON.stringify({
      alertSettings: { rciCutoff: 1.96, noProgressSessions: 3, dropoutDrop: 5, disabledTypes: ["deterioration", "no_progress", "dropout_risk", "safety"] },
    }),
  });
  check("PATCH قوانین هشدار ذخیره شد", p1.body?.ok === true);

  // GAD-7: نوبت ۱ raw=4، نوبت ۲ raw=12 → Δ=8 → RCI=2.50 ≥ 1.96 — اما deterioration غیرفعال است
  await completeOne(jar, c2, "GAD7", [1, 1, 1, 1, 0, 0, 0]);
  await completeOne(jar, c2, "GAD7", [2, 2, 2, 2, 2, 1, 1]);
  check("GAD-7 نوبت ۲ نمره ۱۲ (Δ=۸)", (await latestOf(jar, c2, "GAD7"))?.raw === 12);
  const det = await alertsFor(jar, c2, "deterioration");
  check("هشدار بدتر شدنِ غیرفعال‌شده صادر نشد (RCI=۲٫۵)", det.length === 0, `count=${det.length}`);

  // پاسخ پرخطر با safety → غیرفعال‌سازی safety نادیده گرفته می‌شود
  await completeOne(jar, c2, "PHQ9", [0, 0, 0, 0, 0, 0, 0, 0, 1]);
  const safety = await alertsFor(jar, c2, "safety");
  check("هشدار ایمنی حتی با تلاش برای غیرفعال‌سازی صادر شد (۶.۴)", safety.length === 1, `count=${safety.length}`);

  // فعال‌سازی مجدد → بهبود بزرگ ثبت می‌شود بدون هشدار (بهبود هشدار ندارد)
  await jar.call("/api/profile", {
    method: "PATCH",
    body: JSON.stringify({ alertSettings: { rciCutoff: 1.96, noProgressSessions: 3, dropoutDrop: 5, disabledTypes: [] } }),
  });
  await completeOne(jar, c2, "GAD7", [0, 0, 0, 0, 0, 0, 0]);
  check("با فعال‌سازی مجدد، ثبت بهبود بدون هشدار کار می‌کند", (await latestOf(jar, c2, "GAD7"))?.raw === 0);
}

console.log("رخدادنامه — ثبت گزارش‌ها (۹.۱)");
{
  const r = await jar.call("/api/audit");
  const actions = (r.body?.logs ?? []).map((l) => l.action);
  check("مشاهده گزارش ثبت شد (report_view)", actions.includes("report_view"));
  check("خروجی PDF ثبت شد (report_export)", actions.includes("report_export"));
}

console.log("آفلاین‌مقاوم (۹.۳) — فایل‌های PWA");
{
  const m = await fetch(BASE + "/manifest.json");
  const sw = await fetch(BASE + "/sw.js");
  const off = await fetch(BASE + "/offline.html");
  const ic = await fetch(BASE + "/icon-192.png");
  check("manifest.json سرو می‌شود", m.status === 200);
  check("service worker سرو می‌شود", sw.status === 200);
  check("صفحه آفلاین سرو می‌شود", off.status === 200);
  check("آیکون PWA سرو می‌شود", ic.status === 200 && (ic.headers.get("content-type") ?? "").includes("image/png"));
}

console.log("──────────────────────────────");
if (failed > 0) {
  console.log("شکست‌ها:");
  for (const f of failures) console.log("  • " + f);
}
console.log(`نتیجه فاز ۱: ${passed} موفق / ${failed} ناموفق`);
process.exit(failed > 0 ? 1 : 0);
