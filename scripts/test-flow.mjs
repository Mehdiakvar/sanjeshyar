/**
 * تست جامع API — پوشش معیارهای پذیرش AC1 تا AC7 (بخش ۱۱ PRD)
 * اجرا: node scripts/test-flow.mjs  (سرور باید روی :3000 در حال اجرا باشد)
 */
const BASE = "http://localhost:3000";

// شماره‌های یکتا در هر اجرا تا تست تکرارپذیر باشد
const phoneA = "0935" + String(Math.floor(1000000 + Math.random() * 8999999));
const phoneB = "0936" + String(Math.floor(1000000 + Math.random() * 8999999));

// ── ابزارها ────────────────────────────────────────────────────────────────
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
      /* بدون بدنه JSON */
    }
    return { status: res.status, body };
  }
}

async function login(phone) {
  const jar = new Jar();
  const r1 = await jar.call("/api/auth/request-otp", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
  if (!r1.body?.ok) throw new Error("request-otp ناموفق: " + JSON.stringify(r1.body));
  const r2 = await jar.call("/api/auth/verify-otp", {
    method: "POST",
    body: JSON.stringify({ phone, code: r1.body.devCode }),
  });
  if (!r2.body?.ok) throw new Error("verify-otp ناموفق: " + JSON.stringify(r2.body));
  return { jar, needsProfile: r2.body.needsProfile };
}

async function completeProfile(jar, name) {
  const r = await jar.call("/api/profile", {
    method: "POST",
    body: JSON.stringify({
      fullName: name,
      specialty: "روان‌شناس بالینی",
      licenseNo: "99999",
      timezone: "Asia/Tehran",
      acceptTerms: true,
      defaultInstruments: ["PHQ9", "GAD7", "SRS"],
    }),
  });
  return r.body?.ok === true;
}

function phq9Answers(eightItems, safety) {
  return eightItems.concat([safety]);
}

// ─── شروع ─────────────────────────────────────────────────────────────────
console.log("AC1 — ارسال و تکمیل فرم دوره‌ای");
{
  const { jar, needsProfile } = await login(phoneA);
  check("ثبت‌نام OTP درمانگر جدید + نیاز به پروفایل", needsProfile === true);
  check("تکمیل پروفایل و پذیرش شرایط", await completeProfile(jar, "آقای تست یک"));

  const cr = await jar.call("/api/clients", {
    method: "POST",
    body: JSON.stringify({
      displayName: "مراجع تستی",
      phone: "09351112233",
      primaryDx: "افسردگی",
      tags: "تست",
    }),
  });
  check("ایجاد مراجع (POST /clients)", cr.status === 200 && cr.body?.client?.id, JSON.stringify(cr.body));
  const clientId = cr.body.client.id;

  const sr = await jar.call("/api/assessments", {
    method: "POST",
    body: JSON.stringify({ clientId, instrumentCodes: ["PHQ9", "GAD7"], expiresInHours: 48 }),
  });
  check("ارسال بسته سنجش (POST /assessments)", sr.status === 200 && sr.body?.link, JSON.stringify(sr.body));
  const token = sr.body.link.split("/assess/")[1];

  const gr = await jar.call(`/api/assess/${token}`);
  check(
    "GET /assess/{token} — فرم RTL بدون نصب اپ",
    gr.status === 200 && gr.body?.state === "ready" && gr.body?.items?.length === 9 && gr.body?.instrument?.titleFa,
    `state=${gr.body?.state}`
  );
  check("بدون افشای نام در URL/فرم", !JSON.stringify(gr.body).includes("مراجع تستی"));

  console.log("AC6 — گیت اجباری رضایت");
  const itemIds = gr.body.items.map((i) => i.id);
  const pre = await jar.call(`/api/assess/${token}/responses`, {
    method: "POST",
    body: JSON.stringify({ answers: itemIds.map((id, idx) => ({ itemId: id, value: 1 })) }),
  });
  check("تکلیف پاسخ بدون رضایت → رد می‌شود", pre.status === 403, `status=${pre.status}`);

  const cons = await jar.call(`/api/assess/${token}/consent`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  check("ثبت رضایت آگاهانه", cons.status === 200);

  console.log("AC3 — هشدار ایمنی + پیام حمایتی");
  const t0 = Date.now();
  const sub = await jar.call(`/api/assess/${token}/responses`, {
    method: "POST",
    body: JSON.stringify({
      answers: itemIds.map((id, idx) => ({ itemId: id, value: idx === 8 ? 3 : 2 })),
    }),
  });
  const elapsed = Date.now() - t0;
  check("پاسخ پرخطر ثبت شد", sub.status === 200 && sub.body?.safetyTriggered === true, JSON.stringify(sub.body).slice(0, 120));
  check("پیام حمایتی و شماره‌های کمک به مراجع", Boolean(sub.body?.supportMessage?.includes("۱۴۸۰")));
  check(
    "لینک فرم بعدی بسته برگردانده شد",
    typeof sub.body?.nextToken === "string" && sub.body.nextToken.length > 10
  );

  console.log("AC2 — نمره‌گذاری خودکار < ۲ ثانیه");
  check(`زمان نمره‌گذاری ${elapsed}ms < 2000ms`, elapsed < 2000);

  const sum = await jar.call(`/api/clients/${clientId}/summary`);
  const phq = sum.body?.summary?.trends?.find((t) => t.code === "PHQ9");
  check(
    "نمره خام + باند شدت + تغییر ذخیره شد",
    phq?.latest?.raw === 19 && phq?.latest?.band?.key === "moderately_severe",
    `latest=${JSON.stringify(phq?.latest)}`
  );

  const alerts = await jar.call("/api/alerts?status=open");
  const safety = alerts.body?.alerts?.find((a) => a.type === "safety" && a.clientId === clientId);
  check("هشدار critical برای درمانگر ساخته شد", Boolean(safety));

  // AC3: هشدار تا رسیدگی باز می‌ماند
  const ack = await jar.call(`/api/alerts/${safety.id}/acknowledge`, { method: "POST" });
  check("رسیدگی به هشدار ایمنی", ack.status === 200 && ack.body?.status === "acknowledged");

  // فرم بعدی بسته (GAD7) با توکن تازه
  const g2 = await jar.call(`/api/assess/${sub.body.nextToken}`);
  check("زنجیره فرم بعدی بسته (GAD-7)", g2.body?.state === "ready" && g2.body?.instrument?.code === "GAD7");
  const gadIds = g2.body.items.map((i) => i.id);
  const sub2 = await jar.call(`/api/assess/${sub.body.nextToken}/responses`, {
    method: "POST",
    body: JSON.stringify({ answers: gadIds.map((id) => ({ itemId: id, value: 1 })) }),
  });
  check("تکمیل فرم دوم بسته", sub2.status === 200 && sub2.body?.nextToken === null);

  // نوبت دوم PHQ9 با نمره پایین‌تر → بهبود
  const sr2 = await jar.call("/api/assessments", {
    method: "POST",
    body: JSON.stringify({ clientId, instrumentCodes: ["PHQ9"], expiresInHours: 24 }),
  });
  const t2 = sr2.body.link.split("/assess/")[1];
  const g3 = await jar.call(`/api/assess/${t2}`);
  const ids3 = g3.body.items.map((i) => i.id);
  const sub3 = await jar.call(`/api/assess/${t2}/responses`, {
    method: "POST",
    body: JSON.stringify({ answers: ids3.map((id, idx) => ({ itemId: id, value: idx < 4 ? 2 : idx < 8 ? 1 : 0 })) }),
  });
  check("نوبت دوم ثبت شد", sub3.status === 200);
  const sum2 = await jar.call(`/api/clients/${clientId}/summary`);
  const phq2 = sum2.body?.summary?.trends?.find((t) => t.code === "PHQ9");
  check(
    "تغییر نسبت به نوبت قبل محاسبه شد (۱۲-۱۹=-۷)",
    phq2?.latest?.change === 12 - 19,
    `change=${phq2?.latest?.change}`
  );

  console.log("AC4 — خلاصه پیش‌جلسه");
  check(
    "حداقل دو نوبت سنجش + هشدارها در خلاصه",
    phq2.points.length >= 2 && sum2.body?.summary?.recentAlerts?.length >= 1
  );

  console.log("احراز سبک — تأیید تاریخ تولد (۴.۴)");
  const dcr = await jar.call("/api/clients", {
    method: "POST",
    body: JSON.stringify({
      displayName: "مراجع تاریخ تولد",
      phone: "09351112244",
      dob: "1996-06-04",
      requireDobCheck: true,
    }),
  });
  const dobClientId = dcr.body?.client?.id;
  const dsr = await jar.call("/api/assessments", {
    method: "POST",
    body: JSON.stringify({ clientId: dobClientId, instrumentCodes: ["SRS"] }),
  });
  const dToken = dsr.body.link.split("/assess/")[1];
  const dg = await jar.call(`/api/assess/${dToken}`);
  check("فرم درخواست تأیید تاریخ تولد", dg.body?.requireDob === true);
  const wrong = await jar.call(`/api/assess/${dToken}/verify-dob`, {
    method: "POST",
    body: JSON.stringify({ jy: 1400, jm: 1, jd: 1 }),
  });
  check("تاریخ تولد نادرست رد می‌شود", wrong.status === 400);
  const right = await jar.call(`/api/assess/${dToken}/verify-dob`, {
    method: "POST",
    body: JSON.stringify({ jy: 1375, jm: 3, jd: 15 }),
  });
  check("تاریخ تولد درست پذیرفته می‌شود", right.status === 200);
  await jar.call(`/api/assess/${dToken}/consent`, { method: "POST", body: "{}" });
  const ditems = dg.body.items.map((i) => i.id);
  const dsub = await jar.call(`/api/assess/${dToken}/responses`, {
    method: "POST",
    body: JSON.stringify({ answers: ditems.map((id) => ({ itemId: id, value: 8 })) }),
  });
  check("پس از احراز، SRS ثبت شد", dsub.status === 200);

  console.log("AC5 — ایزوله‌سازی داده بین درمانگران");
  const { jar: jar2 } = await login(phoneB);
  await completeProfile(jar2, "آقای تست دو");
  const iso1 = await jar2.call(`/api/clients/${clientId}/summary`);
  check("درمانگر B به پرونده مراجع درمانگر A دسترسی ندارد", iso1.status === 404);
  const iso2 = await jar2.call(`/api/clients/${clientId}`, { method: "PATCH", body: JSON.stringify({ status: "paused" }) });
  check("ویرایش مراجع دیگری ممکن نیست", iso2.status === 404);
  const iso3 = await jar2.call("/api/assessments", {
    method: "POST",
    body: JSON.stringify({ clientId, instrumentCodes: ["PHQ9"] }),
  });
  check("ارسال فرم برای مراجع دیگری ممکن نیست", iso3.status === 400 || iso3.status === 404);
  const iso4 = await jar2.call("/api/clients");
  check("فهرست مراجعان درمانگر B خالی است", iso4.body?.clients?.length === 0);
  const alertsB = await jar2.call("/api/alerts?status=open");
  check("هشدارهای درمانگر B خالی است", alertsB.body?.alerts?.length === 0);

  console.log("AC7 — حذف/ناشناس‌سازی کامل داده");
  const del = await jar.call(`/api/clients/${clientId}`, { method: "DELETE" });
  check("حذف کامل داده مراجع", del.status === 200);
  const after = await jar.call(`/api/clients/${clientId}/summary`);
  check("پرونده پس از حذف در دسترس نیست", after.status === 404);
  const audit = await jar.call("/api/audit");
  const eraseLog = audit.body?.logs?.find((l) => l.action === "client_erase");
  check("عملیات حذف در رخدادنامه ثبت شد", Boolean(eraseLog));
  const clientsList = await jar.call("/api/clients");
  check("مراجع حذف‌شده از فهرست خارج شد", !clientsList.body?.clients?.some((c) => c.id === clientId));

  console.log("مقدماتی — کتابخانه و رخدادنامه");
  const ins = await jar.call("/api/instruments");
  check("GET /instruments", ins.body?.instruments?.length >= 3);
  const me = await jar.call("/api/auth/me");
  check("GET /api/auth/me", me.body?.therapist?.phone === phoneA);
  const lo = await jar.call("/api/auth/logout", { method: "POST" });
  const meAfter = await jar.call("/api/auth/me");
  check("خروج و باطل‌شدن نشست", lo.status === 200 && meAfter.status === 401);
}

console.log("\n──────────────────────────────");
console.log(`نتیجه: ${passed} موفق / ${failed} ناموفق`);
if (failures.length) {
  console.log("شکست‌ها:");
  failures.forEach((f) => console.log(" -", f));
  process.exit(1);
}
