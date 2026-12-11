/**
 * تست جامع API — پوشش معیارهای پذیرش AC1 تا AC8 (بخش ۱۱ PRD + سیستم مستندات بالینی)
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

  // ═══ AC8 — مستندات بالینی: فرم پذیرش، ریسک/MSE/تشخیص، یادداشت‌های جلسه ═══
  console.log("AC8 — کتابخانه تشخیص DSM-5-TR + ICD-11");
  const dcr2 = await jar.call("/api/clients", {
    method: "POST",
    body: JSON.stringify({ displayName: "مراجع بالینی", phone: "09351112255", tags: "بالینی" }),
  });
  const docClientId = dcr2.body?.client?.id;
  check("ایجاد مراجع برای مستندات بالینی", Boolean(docClientId));

  const dx1 = await jar.call("/api/dx?q=" + encodeURIComponent("افسردگی اساسی عودکننده"));
  check(
    "جستجوی تشخیص فارسی + کد ICD-11",
    dx1.body?.results?.some((r) => r.code === "F33.1" && r.icd11 === "6A71.1"),
    JSON.stringify(dx1.body?.results?.slice(0, 3))
  );
  const dx2 = await jar.call("/api/dx?q=F33.1");
  check("جستجوی کد دقیق ICD-10-CM", dx2.body?.results?.[0]?.code === "F33.1", JSON.stringify(dx2.body?.results?.[0]));
  const dx3 = await jar.call("/api/dx?q=6A70");
  check(
    "جستجو با کد ICD-11",
    dx3.body?.results?.length >= 1 && dx3.body.results.every((r) => (r.icd11 ?? "").startsWith("6A70")),
    JSON.stringify(dx3.body?.results?.[0])
  );
  const dx4 = await jar.call("/api/dx?q=" + encodeURIComponent("شخصیت مرزی"));
  check(
    "اختلال شخصیت مرزی → الگوی مرزی ICD-11 (6D10 + 6D11.5)",
    dx4.body?.results?.some((r) => r.code === "F60.3" && r.icd11 === "6D10 + 6D11.5"),
    JSON.stringify(dx4.body?.results?.[0])
  );

  console.log("AC8 — فرم پذیرش: ریسک، MSE، مواد، تشخیص");
  const INTAKE_HIGH = {
    cc: "خلق افسرده و بی‌خوابی",
    hpi: { onset: "سه ماه پیش پس از آسیب شغلی", duration: "سه ماه", severity: "متوسط تا شدید", course: "نزولی", aggravating: "تنهایی", relieving: "پیاده‌روی", impactWork: "افت عملکرد", impactAcademic: "", impactInterpersonal: "انزوا", notes: "" },
    risk: {
      siLevel: "active_plan", siDetail: "برنامهٔ مصرف دارو",
      attemptsCount: "۱", attemptsMethods: "مصرف دارو، دو سال پیش", attemptsLastDate: "۱۴۰۲",
      hiLevel: "none", hiDetail: "",
      nssi: "past", nssiDetail: "خراش‌زدگی در نوجوانی",
      protective: "حمایت خواهر", overall: "high", safetyPlan: "قرارداد ایمنی تنظیم شد",
    },
    mse: {
      appearance: ["disheveled"], mood: ["depressed"], affect: ["restricted"],
      thought_process: ["logical"], thought_content: ["si", "obsessions"],
      perception: ["intact"], cognition: ["alert_oriented"], insight: ["partial"], judgment: ["impaired"],
    },
    mseNotes: "کاهش روانی-حرکتی خفیف",
    psychHistory: { hospitalizations: "یک بستری دو سال پیش", priorTherapy: "۶ جلسه CBT", priorMeds: "سرترالین ۵۰", trauma: "", familyHistory: "عمه: افسردگی" },
    medicalHistory: { chronicIllness: "کم‌کاری تیروئید", currentMeds: "لووتیروکسین", allergies: "", notes: "" },
    substances: {
      alcohol: { status: "never", frequency: "", lastUse: "", note: "" },
      tobacco: { status: "regular", frequency: "روزانه ۱۰ نخ", lastUse: "امروز", note: "" },
      opioids: { status: "past", frequency: "روزانه", lastUse: "۵ سال پیش", note: "ترک با متادون" },
    },
    dx: { primaryCode: "F33.1", ruleOutCode: "F31.81", provisional: true, notes: "" },
  };
  const intakePut = await jar.call(`/api/clients/${docClientId}/intake`, {
    method: "PUT",
    body: JSON.stringify({ data: INTAKE_HIGH }),
  });
  check(
    "ذخیرهٔ فرم پذیرش با ریسک بالا → پرچم قرمز فعال",
    intakePut.status === 200 && intakePut.body?.ok === true && intakePut.body?.redFlag === true,
    JSON.stringify(intakePut.body)
  );
  check("دلایل پرچم قرمز (ریسک کلی بالا + خودکشی فعال با برنامه)", (intakePut.body?.redFlagReasons ?? []).length >= 2);

  const badPut = await jar.call(`/api/clients/${docClientId}/intake`, {
    method: "PUT",
    body: JSON.stringify({ data: { cc: "" } }),
  });
  check("فرم پذیرش خالی رد می‌شود", badPut.status === 400);

  const intakeGet = await jar.call(`/api/clients/${docClientId}/intake`);
  const ig = intakeGet.body;
  check(
    "بازخوانی CC و MSE چندانتخابی چندحوزه‌ای",
    ig?.intake?.data?.cc === INTAKE_HIGH.cc &&
      (ig?.intake?.data?.mse?.mood ?? []).includes("depressed") &&
      (ig?.intake?.data?.mse?.thought_content ?? []).includes("si") &&
      (ig?.intake?.data?.mse?.insight ?? []).includes("partial"),
    JSON.stringify(ig?.intake?.data?.mse ?? null)
  );
  check(
    "تشخیص DSM-5-TR + نگاشت ICD-11 ذخیره شد (اصلی + تفریقی)",
    ig?.intake?.data?.dx?.primaryCode === "F33.1" && ig?.intake?.data?.dx?.primaryIcd11 === "6A71.1" &&
      ig?.intake?.data?.dx?.ruleOutCode === "F31.81" && ig?.intake?.data?.dx?.ruleOutIcd11 === "6A61",
    JSON.stringify(ig?.intake?.data?.dx ?? null)
  );
  check(
    "مواد: وضعیت غیر از «هرگز» ذخیره و «هرگز» حذف شد",
    Boolean(ig?.intake?.data?.substances?.tobacco) && Boolean(ig?.intake?.data?.substances?.opioids) && !ig?.intake?.data?.substances?.alcohol,
    JSON.stringify(ig?.intake?.data?.substances ?? null)
  );
  check("پرچم قرمز در GET فرم پذیرش", ig?.redFlag?.active === true && Boolean(ig?.redFlag?.note));

  const sumDoc = await jar.call(`/api/clients/${docClientId}/summary`);
  check(
    "پرچم قرمز در خلاصهٔ پرونده (نمایش بالای صفحه) + فرم پذیرش ثبت‌شده",
    sumDoc.body?.summary?.redFlag === true && sumDoc.body?.summary?.redFlagNote?.includes("برنامه") && sumDoc.body?.summary?.intake !== null,
    JSON.stringify(sumDoc.body?.summary?.redFlagNote)
  );
  const alertsDoc = await jar.call("/api/alerts?status=open");
  const redAlert = alertsDoc.body?.alerts?.find((a) => a.clientId === docClientId && a.type === "safety" && a.severity === "critical");
  check("هشدار بحرانی ایمنی از پرچم قرمز ساخته شد", Boolean(redAlert));
  const caseloadDoc = await jar.call("/api/caseload");
  const rowDoc = caseloadDoc.body?.rows?.find((r) => r.id === docClientId);
  check("پرچم قرمز در نمای کل مراجعان", rowDoc?.redFlag === true, JSON.stringify(rowDoc ?? null).slice(0, 80));

  // کاهش ریسک → پایان پرچم قرمز
  const INTAKE_LOW = JSON.parse(JSON.stringify(INTAKE_HIGH));
  INTAKE_LOW.risk.siLevel = "passive";
  INTAKE_LOW.risk.overall = "moderate";
  const put2 = await jar.call(`/api/clients/${docClientId}/intake`, {
    method: "PUT",
    body: JSON.stringify({ data: INTAKE_LOW }),
  });
  check("به‌روزرسانی فرم با ریسک کاهش‌یافته → پرچم قرمز پایان یافت", put2.status === 200 && put2.body?.redFlag === false);
  const alertsDoc2 = await jar.call("/api/alerts?status=open");
  check(
    "هشدار پرچم قرمز با کاهش ریسک بسته شد",
    !(alertsDoc2.body?.alerts ?? []).some((a) => a.clientId === docClientId && a.type === "safety")
  );

  console.log("AC8 — یادداشت جلسه: SOAP / DAP و امضای الکترونیک");
  const soap = await jar.call(`/api/clients/${docClientId}/notes`, {
    method: "POST",
    body: JSON.stringify({
      format: "soap", sessionNo: 1,
      content: { s: "گزارش خلق افسرده", o: "کاهش روانی-حرکتی", a: "افسردگی متوسط", p: "ادامهٔ FLX؛ CBT هفته‌ای یک جلسه" },
    }),
  });
  check("ثبت یادداشت SOAP", soap.status === 200 && Boolean(soap.body?.noteId), JSON.stringify(soap.body));
  const soapId = soap.body.noteId;
  const list1 = await jar.call(`/api/clients/${docClientId}/notes`);
  check("فهرست یادداشت‌ها با خلاصهٔ خودکار (بخش A)", list1.body?.notes?.[0]?.format === "soap" && list1.body.notes[0].summary === "افسردگی متوسط");
  const detail = await jar.call(`/api/clients/${docClientId}/notes/${soapId}`);
  check("بازخوانی محتوای کامل SOAP", detail.body?.note?.content?.s === "گزارش خلق افسرده" && detail.body?.note?.signed === false);

  const signRes = await jar.call(`/api/clients/${docClientId}/notes/${soapId}`, { method: "PATCH", body: JSON.stringify({ sign: true }) });
  check("امضای الکترونیک یادداشت", signRes.status === 200 && signRes.body?.signed === true);
  const signAgain = await jar.call(`/api/clients/${docClientId}/notes/${soapId}`, { method: "PATCH", body: JSON.stringify({ sign: true }) });
  check("امضای دوباره رد می‌شود (۴۰۹)", signAgain.status === 409);
  const editSigned = await jar.call(`/api/clients/${docClientId}/notes/${soapId}`, {
    method: "PATCH",
    body: JSON.stringify({ content: { s: "تغییر پس از امضا" } }),
  });
  check("ویرایش یادداشت امضاشده قفل است (۴۰۹)", editSigned.status === 409);

  const dap = await jar.call(`/api/clients/${docClientId}/notes`, {
    method: "POST",
    body: JSON.stringify({ format: "dap", content: { d: "گزارش خلق + مشاهده", a: "بهبود نسبی", p: "ادامهٔ درمان" } }),
  });
  check("ثبت یادداشت DAP", dap.status === 200 && Boolean(dap.body?.noteId));

  console.log("AC8 — قالب CBT: دستور کار، NAT، خطاهای شناختی، بازسازی");
  const cbt = await jar.call(`/api/clients/${docClientId}/notes`, {
    method: "POST",
    body: JSON.stringify({
      format: "cbt", sessionNo: 2,
      content: {
        agenda: ["مرور تکلیف", "ثبت فکر", "بازسازی شناختی"],
        homeworkReviews: [{ assignment: "دفترچهٔ افکار", status: "partial", reason: "کمبود زمان" }],
        nats: [{ situation: "جلسهٔ کاری", thought: "همه فکر می‌کنند من شکست خورده‌ام", emotion: "شرم", intensity: 85, behavior: "سکوت و ترک جلسه" }],
        distortions: ["mind_reading", "all_or_nothing", "bogus_value"],
        restructurings: [{ thought: "همه فکر می‌کنند من شکست خورده‌ام", evidenceFor: "بدون مدرک", evidenceAgainst: "دو همکار تشویقم کردند", alternative: "نمی‌دانم دیگران چه فکری می‌کنند؛ شواهد واقعی حاکی از همکاری خوب است", action: "درخواست بازخورد" }],
        sessionSummary: "کار روی ذهن‌خوانی",
        nextHomework: "تست باور سه فکر",
      },
    }),
  });
  check("ثبت یادداشت CBT", cbt.status === 200 && Boolean(cbt.body?.noteId));
  const cbtDetail = await jar.call(`/api/clients/${docClientId}/notes/${cbt.body.noteId}`);
  const cc = cbtDetail.body?.note?.content ?? {};
  check(
    "زنجیرهٔ NAT (موقفه/فکر/هیجان/شدت/رفتار) ذخیره شد",
    cc.nats?.[0]?.intensity === 85 && String(cc.nats?.[0]?.thought ?? "").includes("شکست")
  );
  check(
    "چک‌لیست خطاهای شناختی بِرنز + حذف مقدار نامعتبر",
    (cc.distortions ?? []).includes("mind_reading") && !(cc.distortions ?? []).includes("bogus_value")
  );
  check(
    "بازسازی شناختی (شواهد برای/ضد + فکر جایگزین + اقدام)",
    String(cc.restructurings?.[0]?.evidenceAgainst ?? "").includes("تشویق") && Boolean(cc.restructurings?.[0]?.alternative)
  );

  console.log("AC8 — قالب طرحواره‌درمانی: ۱۸ طرحواره یانگ + مدها");
  const schemaNote = await jar.call(`/api/clients/${docClientId}/notes`, {
    method: "POST",
    body: JSON.stringify({
      format: "schema", sessionNo: 3,
      content: {
        schemasActive: ["ds", "ab", "bogus_schema"],
        modesActive: ["vulnerable_child", "enraged_child", "self_aggrandizer", "punitive_parent"],
        healthyAdultAccess: 3,
        healthyAdultNotes: "بزرگسال سالم در مواجهه ضعیف است",
        techniques: ["imagery_rescripting", "chair_work"],
        imageryNotes: "تصویر ذهنی طرد والد",
        sessionNotes: "تمرکز بر حوزهٔ گسست و طرد",
        homework: "کارت ضدطرحواره",
      },
    }),
  });
  check("ثبت یادداشت طرحواره‌درمانی", schemaNote.status === 200 && Boolean(schemaNote.body?.noteId));
  const schemaDetail = await jar.call(`/api/clients/${docClientId}/notes/${schemaNote.body.noteId}`);
  const sc = schemaDetail.body?.note?.content ?? {};
  check(
    "طرحواره‌های فعال (بدون مقدار نامعتبر) ذخیره شد",
    (sc.schemasActive ?? []).includes("ds") && (sc.schemasActive ?? []).includes("ab") && !(sc.schemasActive ?? []).includes("bogus_schema")
  );
  check(
    "مدهای فعال شامل خشم وحشیانه و خودبزرگ‌بین + دسترس‌پذیری بزرگسال سالم ۰-۱۰",
    (sc.modesActive ?? []).includes("enraged_child") && (sc.modesActive ?? []).includes("self_aggrandizer") && sc.healthyAdultAccess === 3
  );

  console.log("AC8 — قالب روان‌تحلیلی: دفاع‌ها، CCRT، ضدانتقال محرمانه");
  const psy = await jar.call(`/api/clients/${docClientId}/notes`, {
    method: "POST",
    body: JSON.stringify({
      format: "psychodynamic", sessionNo: 4,
      content: {
        unconsciousTopics: ["dreams", "free_association", "slips"],
        dreams: "خواب پل و آب راورد",
        slips: "خطاب‌کردن درمانگر به نام پدر",
        fantasies: "",
        freeAssociation: "تداعی‌ها حول طرد",
        defenses: ["projection", "intellectualization", "splitting"],
        defenseNotes: "فرافکنی غالب",
        transference: "انتقال مادرانه",
        countertransference: "واکنش نجات‌دهندگی — برای سوپرویژن",
        ccrtWish: "to_be_loved", ccrtWishText: "",
        ccrtResponseOther: "دیگری مرا رد می‌کند",
        ccrtResponseSelf: "خشم و عقب‌کشیدن",
        sessionNotes: "تحلیل مقاومت",
      },
    }),
  });
  check("ثبت یادداشت روان‌تحلیلی", psy.status === 200 && Boolean(psy.body?.noteId));
  const psyDetail = await jar.call(`/api/clients/${docClientId}/notes/${psy.body.noteId}`);
  const pc = psyDetail.body?.note?.content ?? {};
  check(
    "سازوکارهای دفاعی (سلسله‌مراتب وایلنت) + محتوای ناهشیار ذخیره شد",
    (pc.defenses ?? []).includes("splitting") && (pc.unconsciousTopics ?? []).includes("slips")
  );
  check(
    "CCRT سه‌بخشی (آرزو/واکنش دیگری/واکنش خود) ذخیره شد",
    pc.ccrtWish === "to_be_loved" && String(pc.ccrtResponseOther ?? "").includes("رد") && Boolean(pc.ccrtResponseSelf)
  );
  check("ضدانتقال محرمانه برای سوپرویژن ذخیره شد", String(pc.countertransference ?? "").includes("سوپرویژن"));

  console.log("AC8 — قالب ACT: Hexaflex شش‌بعدی ۰-۱۰");
  const act = await jar.call(`/api/clients/${docClientId}/notes`, {
    method: "POST",
    body: JSON.stringify({
      format: "act", sessionNo: 5,
      content: {
        hexaflex: { acceptance: 3, defusion: 2, present_moment: 8, self_as_context: 7, values: 6, committed_action: 5, bogus_dim: 9 },
        hexaflexNotes: "ضعف برتر در گسست شناختی",
        valuesWork: "ارزش خانواده و صمیمیت",
        barriers: "اجتناب تجربه‌ای",
        exercises: "تمرین ناظر خود",
        sessionNotes: "",
        homework: "تمرین پذیرش روزانه",
      },
    }),
  });
  check("ثبت یادداشت ACT", act.status === 200 && Boolean(act.body?.noteId));
  const actDetail = await jar.call(`/api/clients/${docClientId}/notes/${act.body.noteId}`);
  const ac2 = actDetail.body?.note?.content ?? {};
  check(
    "شش بُعد Hexaflex ذخیره و بُعد نامعتبر حذف شد",
    ["acceptance", "defusion", "present_moment", "self_as_context", "values", "committed_action"].every((k) => typeof ac2.hexaflex?.[k] === "number") && ac2.hexaflex?.bogus_dim === undefined
  );
  check("خلاصهٔ خودکار ACT", actDetail.body?.note?.summary?.startsWith("Hexaflex:") === true, actDetail.body?.note?.summary);

  console.log("AC8 — نکتهٔ پرخطر در یادداشت → پرچم قرمز پرونده");
  const risky = await jar.call(`/api/clients/${docClientId}/notes`, {
    method: "POST",
    body: JSON.stringify({
      format: "soap", sessionNo: 6,
      content: { s: "گزارش وخیم‌ترشدن افکار", o: "پریشانی و گریه", a: "افسردگی شدید", p: "پیگیری فوری و تماس فردا", riskNote: "افکار خودکشی فعال مطرح شد — پروتکل ایمنی اجرا شد" },
    }),
  });
  check("یادداشت با بند ریسک → riskFlag", risky.body?.riskFlag === true);
  const sumDoc3 = await jar.call(`/api/clients/${docClientId}/summary`);
  check("پرچم قرمز از یادداشت جلسه فعال شد", sumDoc3.body?.summary?.redFlag === true);
  const alertsDoc3 = await jar.call("/api/alerts?status=open");
  check(
    "هشدار ایمنی بحرانی از یادداشت ساخته شد",
    Boolean((alertsDoc3.body?.alerts ?? []).find((a) => a.clientId === docClientId && a.type === "safety" && a.severity === "critical"))
  );

  const delNote = await jar.call(`/api/clients/${docClientId}/notes/${dap.body.noteId}`, { method: "DELETE" });
  check("حذف یادداشت DAP", delNote.status === 200);
  const listAfterDel = await jar.call(`/api/clients/${docClientId}/notes`);
  check("یادداشت حذف‌شده از فهرست خارج شد", !(listAfterDel.body?.notes ?? []).some((n) => n.id === dap.body.noteId));

  const auditDoc = await jar.call("/api/audit");
  const actSet = new Set((auditDoc.body?.logs ?? []).map((l) => l.action));
  check(
    "رخدادنامه: عملیات مستندات (جستجوی تشخیص، فرم پذیرش، ثبت/امضای یادداشت) ثبت شد",
    actSet.has("dx_search") && actSet.has("intake_save") && actSet.has("note_create") && actSet.has("note_sign"),
    [...actSet].filter((a) => a.includes("note") || a.includes("intake") || a.includes("dx")).join(",")
  );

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

  // ایزوله‌سازی مستندات بالینی (AC8 + AC5)
  const isoIntake = await jar2.call(`/api/clients/${docClientId}/intake`);
  check("فرم پذیرش مراجع A برای درمانگر B نامرئی است (۴۰۴)", isoIntake.status === 404);
  const isoNotes = await jar2.call(`/api/clients/${docClientId}/notes`);
  check("یادداشت‌های مراجع A برای درمانگر B نامرئی است (۴۰۴)", isoNotes.status === 404);
  const isoNotePost = await jar2.call(`/api/clients/${docClientId}/notes`, {
    method: "POST",
    body: JSON.stringify({ format: "soap", content: { s: "درج غیرمجاز" } }),
  });
  check("ثبت یادداشت برای مراجع درمانگر دیگر ممکن نیست", isoNotePost.status === 404);
  const isoIntakePut = await jar2.call(`/api/clients/${docClientId}/intake`, {
    method: "PUT",
    body: JSON.stringify({ data: { cc: "درج غیرمجاز" } }),
  });
  check("ویرایش فرم پذیرش مراجع درمانگر دیگر ممکن نیست", isoIntakePut.status === 404);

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
