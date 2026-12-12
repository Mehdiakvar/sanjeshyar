"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import DxSearchBox from "@/components/DxSearchBox";
import { jDateTime } from "@/lib/jalali";
import { faNum } from "@/lib/fa";
import {
  MSE_SECTIONS,
  SI_LEVELS,
  HI_LEVELS,
  NSSI_STATUS,
  RISK_OVERALL_LEVELS,
  SUBSTANCE_CATEGORIES,
  SUBSTANCE_STATUS_OPTIONS,
} from "@/lib/clinical-data";
import {
  deriveRedFlag,
  emptyIntake,
  type IntakeData,
} from "@/lib/intake";

/** ─── اجزای کوچک ──────────────────────────────────────────────────────── */

function Field({
  label,
  hint,
  value,
  onChange,
  rows = 3,
  placeholder,
  required,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-bold text-slate-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      {hint && <p className="mb-1 text-[11px] leading-5 text-slate-400">{hint}</p>}
      <textarea
        dir="rtl"
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm leading-7 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
      />
    </div>
  );
}

function LevelPicker({
  options,
  value,
  onChange,
  tone = "cyan",
}: {
  options: { value: string; label: string; hint: string }[];
  value: string;
  onChange: (v: string) => void;
  tone?: "cyan" | "red";
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {options.map((o) => {
        const active = value === o.value;
        const danger = tone === "red" && ["active", "active_plan", "active_plan_means", "high", "recent"].includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`rounded-xl border px-3 py-2.5 text-start transition ${
              active
                ? danger
                  ? "border-red-500 bg-red-50 ring-2 ring-red-200"
                  : "border-cyan-700 bg-cyan-50 ring-2 ring-cyan-100"
                : "border-slate-200 bg-white hover:border-slate-300"
            }`}
          >
            <span className={`block text-sm font-bold ${active ? (danger ? "text-red-800" : "text-cyan-900") : "text-slate-700"}`}>
              {o.label}
            </span>
            <span className="mt-0.5 block text-[11px] leading-5 text-slate-500">{o.hint}</span>
          </button>
        );
      })}
    </div>
  );
}

function CheckGrid({
  title,
  subtitle,
  options,
  selected,
  onToggle,
}: {
  title: string;
  subtitle?: string;
  options: { value: string; label: string; en?: string }[];
  selected: string[];
  onToggle: (v: string) => void;
}) {
  return (
    <fieldset className="rounded-2xl border border-slate-200 bg-white p-4">
      <legend className="px-1 text-sm font-black text-slate-800">{title}</legend>
      {subtitle && <p className="mb-2 text-[11px] leading-5 text-slate-400">{subtitle}</p>}
      <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
        {options.map((o) => (
          <label
            key={o.value}
            className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 transition hover:bg-slate-50"
          >
            <input
              type="checkbox"
              checked={selected.includes(o.value)}
              onChange={() => onToggle(o.value)}
              className="mt-1 h-4 w-4 accent-cyan-700"
            />
            <span className="flex flex-col">
              <span className="text-[13px] font-medium leading-6 text-slate-700">{o.label}</span>
              {o.en && (
                <span dir="ltr" className="text-[10px] leading-4 text-slate-400">{o.en}</span>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** ─── گام‌های ویزارد ─────────────────────────────────────────────────────── */

type StepKey = "cc_hpi" | "risk" | "mse" | "history" | "substances" | "dx";

const STEPS: { key: StepKey; label: string; short: string }[] = [
  { key: "cc_hpi", label: "شکایت اصلی و شرح حال", short: "شکایت و شرح حال" },
  { key: "risk", label: "ارزیابی ریسک", short: "ریسک" },
  { key: "mse", label: "معاینهٔ وضعیت روانی", short: "MSE" },
  { key: "history", label: "سابقه‌های بالینی", short: "سابقه‌ها" },
  { key: "substances", label: "مصرف مواد", short: "مواد" },
  { key: "dx", label: "تشخیص", short: "تشخیص" },
];

function stepDone(step: StepKey, d: IntakeData): boolean {
  switch (step) {
    case "cc_hpi":
      return Boolean(d.cc.trim() || d.hpi.onset.trim() || d.hpi.duration.trim() || d.hpi.severity.trim() || d.hpi.notes.trim());
    case "risk":
      return Boolean(
        d.risk.siLevel !== "none" || d.risk.hiLevel !== "none" || d.risk.nssi !== "none" ||
        d.risk.overall !== "low" || d.risk.attemptsCount.trim() || d.risk.protective.trim() || d.risk.safetyPlan.trim()
      );
    case "mse":
      return Object.keys(d.mse).length > 0 || d.mseNotes.trim().length > 0;
    case "history":
      return Boolean(
        d.psychHistory.hospitalizations.trim() || d.psychHistory.priorTherapy.trim() || d.psychHistory.priorMeds.trim() ||
        d.psychHistory.trauma.trim() || d.psychHistory.familyHistory.trim() ||
        d.medicalHistory.chronicIllness.trim() || d.medicalHistory.currentMeds.trim() || d.medicalHistory.allergies.trim()
      );
    case "substances":
      return Object.keys(d.substances).length > 0;
    case "dx":
      return Boolean(d.dx.primaryCode || d.dx.notes.trim());
  }
}

/** ─── فرم اصلی (حالت ویرایش — ویزارد گام‌به‌گام) ────────────────────────────── */

export default function IntakeForm({
  clientId,
  clientName,
  initialData,
  initialRedFlag,
  updatedAtISO,
}: {
  clientId: string;
  clientName: string;
  initialData: IntakeData | null;
  initialRedFlag: { active: boolean; note: string | null };
  updatedAtISO: string | null;
}) {
  const router = useRouter();
  const [data, setData] = useState<IntakeData>(initialData ?? emptyIntake());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  const rf = useMemo(() => deriveRedFlag(data), [data]);
  const redFlagActive = rf.flag;
  const previouslyActive = initialRedFlag.active;
  const baseline = useMemo(() => JSON.stringify(initialData ?? emptyIntake()), [initialData]);
  const dirty = useMemo(() => JSON.stringify(data) !== baseline, [data, baseline]);

  // محافظ تغییرات ذخیره‌نشده هنگام بستن/ترک صفحه
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  function goto(i: number) {
    setStep(Math.max(0, Math.min(STEPS.length - 1, i)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ─── آپدیترها ───
  const setH = (k: keyof IntakeData["hpi"]) => (v: string) =>
    setData((d) => ({ ...d, hpi: { ...d.hpi, [k]: v } }));
  const setR = (k: keyof IntakeData["risk"]) => (v: string) =>
    setData((d) => ({ ...d, risk: { ...d.risk, [k]: v } }));
  const setP = (k: keyof IntakeData["psychHistory"]) => (v: string) =>
    setData((d) => ({ ...d, psychHistory: { ...d.psychHistory, [k]: v } }));
  const setM = (k: keyof IntakeData["medicalHistory"]) => (v: string) =>
    setData((d) => ({ ...d, medicalHistory: { ...d.medicalHistory, [k]: v } }));

  const toggleMse = (sectionKey: string, value: string) =>
    setData((d) => {
      const cur = d.mse[sectionKey] ?? [];
      const next = cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value];
      const mse = { ...d.mse };
      if (next.length > 0) mse[sectionKey] = next;
      else delete mse[sectionKey];
      return { ...d, mse };
    });

  const setSubstance = (key: string, patch: Partial<IntakeData["substances"][string]>) =>
    setData((d) => {
      const cur = d.substances[key] ?? { status: "never", frequency: "", lastUse: "", note: "" };
      return { ...d, substances: { ...d.substances, [key]: { ...cur, ...patch } } };
    });

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/clients/${clientId}/intake`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ data }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "ذخیره ناموفق بود");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      // پس از ذخیره، نمای «سند بالینی» فرم نمایش داده می‌شود (جدایی کامل نمایش/ویرایش)
      router.push(`/clients/${clientId}/intake?saved=1`);
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setSaving(false);
    }
  }

  // ─── محتوای هر گام ───
  function stepContent(): ReactNode {
    switch (STEPS[step].key) {
      case "cc_hpi":
        return (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 flex items-center gap-2 text-base font-black text-slate-900">
                <span className="rounded-lg bg-cyan-50 px-2 py-0.5 font-mono text-xs text-cyan-700">CC</span>
                شکایت اصلی (Chief Complaint)
                <span className="text-xs font-bold text-red-500">*</span>
              </h2>
              <Field
                label="شکایت اصلی مراجع — به بیان خودش"
                hint="مثلاً: «دو ماه است خوابم به هم خورده و حوصلهٔ هیچ‌کدام از کارهایم را ندارم.» — بدون این بخش، سند پذیرش بی‌سرمایه می‌شود."
                value={data.cc}
                onChange={(v) => setData((d) => ({ ...d, cc: v }))}
                rows={3}
                placeholder="شرح کوتاه شکایت با نقل‌قول مراجع…"
                required
              />
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 flex items-center gap-2 text-base font-black text-slate-900">
                <span className="rounded-lg bg-cyan-50 px-2 py-0.5 font-mono text-xs text-cyan-700">HPI</span>
                شرح حال فعلی (History of Present Illness)
              </h2>
              <div className="grid gap-4 lg:grid-cols-2">
                <Field label="شروع و محرک (Onset)" hint="چه زمانی و پس از چه اتفاقی شروع شد؟" value={data.hpi.onset} onChange={setH("onset")} rows={2} />
                <Field label="مدت (Duration)" hint="مثلاً: حدود ۳ ماه، با نوسان" value={data.hpi.duration} onChange={setH("duration")} rows={2} />
                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-700">شدت کلی (Severity)</label>
                  <select
                    dir="rtl"
                    value={data.hpi.severity}
                    onChange={(e) => setH("severity")(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-cyan-600"
                  >
                    <option value="">— انتخاب —</option>
                    <option value="خفیف">خفیف — کارکرد روزانه حفظ شده</option>
                    <option value="متوسط">متوسط — افت بخشی در کارکرد</option>
                    <option value="شدید">شدید — اختلال قابل‌توجه در کارکرد</option>
                    <option value="بسیار شدید">بسیار شدید — ناتوان‌کننده</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-bold text-slate-700">سیر (Course)</label>
                  <select
                    dir="rtl"
                    value={data.hpi.course}
                    onChange={(e) => setH("course")(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-cyan-600"
                  >
                    <option value="">— انتخاب —</option>
                    <option value="حاد">حاد (شروع ناگهانی)</option>
                    <option value="مزمن">مزمن</option>
                    <option value="بهبودیابنده">در حال بهبود</option>
                    <option value="بدترشونده">بدترشونده</option>
                    <option value="نوسانی">نوسانی / حمله‌ای</option>
                    <option value="بدون تغییر">بدون تغییر</option>
                  </select>
                </div>
                <Field label="عوامل تشدیدکننده (Aggravating)" hint="چه چیزهایی علائم را بدتر می‌کند؟" value={data.hpi.aggravating} onChange={setH("aggravating")} rows={2} />
                <Field label="عوامل کاهنده (Relieving)" hint="چه چیزهایی کمک می‌کند؟" value={data.hpi.relieving} onChange={setH("relieving")} rows={2} />
                <Field label="تأثیر بر شغل (Occupational impact)" value={data.hpi.impactWork} onChange={setH("impactWork")} rows={2} />
                <Field label="تأثیر بر تحصیل (Academic impact)" value={data.hpi.impactAcademic} onChange={setH("impactAcademic")} rows={2} />
                <Field label="تأثیر بر روابط (Interpersonal impact)" value={data.hpi.impactInterpersonal} onChange={setH("impactInterpersonal")} rows={2} />
                <Field label="یادداشت تکمیلی HPI" value={data.hpi.notes} onChange={setH("notes")} rows={2} />
              </div>
            </section>
          </div>
        );

      case "risk":
        return (
          <section className={`rounded-2xl border-2 bg-white p-5 shadow-sm ${redFlagActive ? "border-red-300" : "border-slate-200"}`}>
            <h2 className="mb-1 flex items-center gap-2 text-base font-black text-red-700">
              <span className="rounded-lg bg-red-50 px-2 py-0.5 font-mono text-xs">RISK</span>
              ارزیابی ریسک (بخش کلیدی ایمنی)
            </h2>
            <p className="mb-4 text-[11px] leading-5 text-slate-500">
              سطح‌بندی افکار خودکشی مطابق چارچوب غربالگری ریسک کلمبیا (C-SSRS) است. انتخاب «فعال با برنامه/ابزار» یا ریسک کلی
              «بالا» به‌طور خودکار پرچم قرمز پرونده را فعال می‌کند و این فعال‌سازی قابل تعطیل‌کردن نیست.
            </p>

            <div className="space-y-5">
              <div>
                <p className="mb-2 text-sm font-bold text-slate-700">۱) افکار مرگ و خودکشی (Suicidal Ideation)</p>
                <LevelPicker options={SI_LEVELS} value={data.risk.siLevel} onChange={setR("siLevel")} tone="red" />
                {data.risk.siLevel !== "none" && (
                  <div className="mt-3">
                    <Field
                      label="جزئیات افکار خودکشی"
                      hint="تعداد دفعات، شدت، قصد، بازهٔ زمانی — به‌علاوه پایش علائم هشدار کلامی و رفتاری"
                      value={data.risk.siDetail}
                      onChange={setR("siDetail")}
                      rows={3}
                    />
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                <p className="mb-2 text-sm font-bold text-slate-700">۲) سابقهٔ اقدام به خودکشی (Attempt History)</p>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[13px] font-bold text-slate-600">تعداد اقدامات قبلی</label>
                    <input
                      dir="ltr"
                      inputMode="numeric"
                      value={data.risk.attemptsCount}
                      onChange={(e) => setR("attemptsCount")(e.target.value.replace(/[^\d۰-۹]/g, "").slice(0, 3))}
                      placeholder="0"
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-cyan-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] font-bold text-slate-600">روش‌ها (Methods)</label>
                    <input
                      dir="rtl"
                      value={data.risk.attemptsMethods}
                      onChange={(e) => setR("attemptsMethods")(e.target.value)}
                      placeholder="مثلاً: مصرف دارو"
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-cyan-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[13px] font-bold text-slate-600">تاریخ آخرین اقدام (شمسی)</label>
                    <input
                      dir="rtl"
                      value={data.risk.attemptsLastDate}
                      onChange={(e) => setR("attemptsLastDate")(e.target.value.slice(0, 40))}
                      placeholder="مثلاً: ۱۴۰۲/۰۵/۱۲"
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-cyan-600"
                    />
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-bold text-slate-700">۳) افکار آسیب به دیگران (Homicidal Ideation)</p>
                <LevelPicker options={HI_LEVELS} value={data.risk.hiLevel} onChange={setR("hiLevel")} tone="red" />
                {data.risk.hiLevel !== "none" && (
                  <div className="mt-3">
                    <Field
                      label="جزئیات — قصد، هدف مشخص، دسترسی به ابزار"
                      hint="در صورت وجود قصد مشخص و هدف، الزامات قانونی و پروتکل حفاظت را بررسی کنید."
                      value={data.risk.hiDetail}
                      onChange={setR("hiDetail")}
                      rows={2}
                    />
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 text-sm font-bold text-slate-700">
                  ۴) خودکشی‌گری غیرخودکشی (NSSI — آسیب عمدی بدون قصد مرگ)
                </p>
                <LevelPicker options={NSSI_STATUS} value={data.risk.nssi} onChange={setR("nssi")} tone="red" />
                {data.risk.nssi !== "none" && (
                  <div className="mt-3">
                    <Field label="جزئیات NSSI" hint="روش، بسامد، آخرین مورد" value={data.risk.nssiDetail} onChange={setR("nssiDetail")} rows={2} />
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 text-sm font-bold text-slate-700">۵) ارزیابی کلی ریسک درمانگر</p>
                <LevelPicker options={RISK_OVERALL_LEVELS} value={data.risk.overall} onChange={setR("overall")} tone="red" />
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <Field
                  label="عوامل حفاظتی (Protective Factors)"
                  hint="مثلاً: حمایت خانواده، مسئولیت فرزند، باور مذهبی، آینده‌نگری"
                  value={data.risk.protective}
                  onChange={setR("protective")}
                  rows={3}
                />
                <Field
                  label="طرح ایمنی (Safety Plan)"
                  hint="مراحل استاندارد طرح ایمنی: نشانه‌های هشدار شخصی، راهبردهای مقابله‌ای، تماس‌های اطمینان‌بخش، محدودسازی دسترسی به ابزار، شماره‌های اورژانس"
                  value={data.risk.safetyPlan}
                  onChange={setR("safetyPlan")}
                  rows={3}
                />
              </div>
            </div>
          </section>
        );

      case "mse":
        return (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-1 flex items-center gap-2 text-base font-black text-slate-900">
              <span className="rounded-lg bg-cyan-50 px-2 py-0.5 font-mono text-xs text-cyan-700">MSE</span>
              معاینهٔ وضعیت روانی (Mental Status Examination)
            </h2>
            <p className="mb-4 text-[11px] leading-5 text-slate-500">
              ساختار استاندارد MSE با ۱۱ حوزهٔ بالینی؛ هر حوزه چندانتخابی است (چند گزینه هم‌زمان قابل انتخاب است). موارد
              انگلیسی برای مطابقت با ادبیات بین‌المللی زیر برچسب فارسی آمده است.
            </p>
            <div className="space-y-3">
              {MSE_SECTIONS.map((sec) => (
                <CheckGrid
                  key={sec.key}
                  title={`${sec.titleFa} — ${sec.titleEn}`}
                  options={sec.options}
                  selected={data.mse[sec.key] ?? []}
                  onToggle={(v) => toggleMse(sec.key, v)}
                />
              ))}
              <Field label="یادداشت توصیفی MSE" hint="شرح آزاد مشاهده‌های درمانگر در جلسهٔ پذیرش" value={data.mseNotes} onChange={(v) => setData((d) => ({ ...d, mseNotes: v }))} rows={3} />
            </div>
          </section>
        );

      case "history":
        return (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-base font-black text-slate-900">تاریخچهٔ روان‌پزشکی، روان‌درمانی و پزشکی</h2>
            <div className="grid gap-4 lg:grid-cols-2">
              <Field label="سابقهٔ بستری روان‌پزشکی (Hospitalizations)" hint="کجا، کِی، به چه علت، چه مدت" value={data.psychHistory.hospitalizations} onChange={setP("hospitalizations")} rows={2} />
              <Field label="روان‌درمانی/مشاورهٔ قبلی (Prior therapy)" hint="نوع درمان، تعداد جلسات، علت قطع" value={data.psychHistory.priorTherapy} onChange={setP("priorTherapy")} rows={2} />
              <Field label="داروهای روان‌پزشکی قبلی/فعلی" value={data.psychHistory.priorMeds} onChange={setP("priorMeds")} rows={2} />
              <Field label="تروما، آزار یا طرد (Trauma/Abuse)" hint="نوع، سن وقوع، مجری — با احتیاط حرفه‌ای ثبت شود" value={data.psychHistory.trauma} onChange={setP("trauma")} rows={2} />
              <Field label="سابقهٔ خانوادگی (Family psychiatric history)" hint="اختلال یا بستری اعضای خانوادهٔ درجهٔ یک" value={data.psychHistory.familyHistory} onChange={setP("familyHistory")} rows={2} />
              <Field label="بیماری‌های مزمن جسمی" hint="مثلاً: تیروئید، دیابت، صرع، قلبی" value={data.medicalHistory.chronicIllness} onChange={setM("chronicIllness")} rows={2} />
              <Field label="داروهای جسمی فعلی" value={data.medicalHistory.currentMeds} onChange={setM("currentMeds")} rows={2} />
              <Field label="حساسیت دارویی" value={data.medicalHistory.allergies} onChange={setM("allergies")} rows={2} />
              <Field label="سایر مطالب پزشکی" value={data.medicalHistory.notes} onChange={setM("notes")} rows={2} />
            </div>
          </section>
        );

      case "substances":
        return (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-1 text-base font-black text-slate-900">تاریخچهٔ مصرف مواد (Substance Use)</h2>
            <p className="mb-4 text-[11px] leading-5 text-slate-500">
              برای هر ماده، وضعیت مصرف را تعیین کنید؛ برای هر مورد غیر از «هرگز» فیلدهای بسامد و آخرین مصرف فعال می‌شود.
              دسته‌های استاندارد مطابق با بافت کلینیکی ایران تنظیم شده است.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 text-start font-medium">ماده</th>
                    <th className="py-2 text-start font-medium">وضعیت</th>
                    <th className="py-2 text-start font-medium">بسامد</th>
                    <th className="py-2 text-start font-medium">آخرین مصرف</th>
                  </tr>
                </thead>
                <tbody>
                  {SUBSTANCE_CATEGORIES.map((cat) => {
                    const s = data.substances[cat.key] ?? { status: "never", frequency: "", lastUse: "", note: "" };
                    const isUse = s.status !== "never";
                    return (
                      <tr key={cat.key} className={`border-b border-slate-100 ${isUse ? "bg-amber-50/40" : ""}`}>
                        <td className="py-2">
                          <span className="font-bold text-slate-700">{cat.label}</span>
                          <span dir="ltr" className="block text-[10px] text-slate-400">{cat.en}</span>
                        </td>
                        <td className="py-2">
                          <select
                            dir="rtl"
                            value={s.status}
                            onChange={(e) => setSubstance(cat.key, { status: e.target.value })}
                            className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-[13px] outline-none focus:border-cyan-600"
                          >
                            {SUBSTANCE_STATUS_OPTIONS.map((o) => (
                              <option key={o.value} value={o.value}>{o.label}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2">
                          <input
                            dir="rtl"
                            disabled={!isUse}
                            value={s.frequency}
                            onChange={(e) => setSubstance(cat.key, { frequency: e.target.value.slice(0, 120) })}
                            placeholder={isUse ? "مثلاً: روزانه / ۳ بار در هفته" : "—"}
                            className="w-40 rounded-xl border border-slate-300 px-3 py-1.5 text-[13px] outline-none focus:border-cyan-600 disabled:bg-slate-50 disabled:text-slate-300"
                          />
                        </td>
                        <td className="py-2">
                          <input
                            dir="rtl"
                            disabled={!isUse}
                            value={s.lastUse}
                            onChange={(e) => setSubstance(cat.key, { lastUse: e.target.value.slice(0, 120) })}
                            placeholder={isUse ? "مثلاً: ۱۴۰۴/۰۸/۰۳" : "—"}
                            className="w-36 rounded-xl border border-slate-300 px-3 py-1.5 text-[13px] outline-none focus:border-cyan-600 disabled:bg-slate-50 disabled:text-slate-300"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {Object.keys(data.substances).length > 0 && (
              <p className="mt-2 text-[11px] text-amber-700">
                {faNum(Object.keys(data.substances).length)} ماده با مصرف ثبت شده است — در ارزیابی کلی ریسک و تداخل دارویی لحاظ شود.
              </p>
            )}
          </section>
        );

      case "dx":
        return (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-1 text-base font-black text-slate-900">تشخیص اولیه (DSM-5-TR / ICD-11)</h2>
            <p className="mb-4 text-[11px] leading-5 text-slate-500">
              جستجو روی نام فارسی/انگلیسی و کد ICD-10-CM (کد رسمی DSM-5-TR) انجام می‌شود؛ در صورت وجود، کد مرجع ICD-11 (WHO)
              خودکار ثبت می‌شود.
            </p>
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-sm font-bold text-slate-700">تشخیص اصلی (Primary)</p>
                <DxSearchBox
                  value={
                    data.dx.primaryCode
                      ? { code: data.dx.primaryCode, label: data.dx.primaryLabel, icd11: data.dx.primaryIcd11 }
                      : null
                  }
                  onSelect={(e) =>
                    setData((d) => ({
                      ...d,
                      dx: { ...d.dx, primaryCode: e.code, primaryLabel: e.label, primaryIcd11: e.icd11 },
                    }))
                  }
                  onClear={() =>
                    setData((d) => ({ ...d, dx: { ...d.dx, primaryCode: null, primaryLabel: "", primaryIcd11: "" } }))
                  }
                />
              </div>
              <div>
                <p className="mb-2 text-sm font-bold text-slate-700">تشخیص افتراقی (Rule-out / Differential)</p>
                <DxSearchBox
                  value={
                    data.dx.ruleOutCode
                      ? { code: data.dx.ruleOutCode, label: data.dx.ruleOutLabel, icd11: data.dx.ruleOutIcd11 }
                      : null
                  }
                  onSelect={(e) =>
                    setData((d) => ({
                      ...d,
                      dx: { ...d.dx, ruleOutCode: e.code, ruleOutLabel: e.label, ruleOutIcd11: e.icd11 },
                    }))
                  }
                  onClear={() =>
                    setData((d) => ({ ...d, dx: { ...d.dx, ruleOutCode: null, ruleOutLabel: "", ruleOutIcd11: "" } }))
                  }
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={data.dx.provisional}
                  onChange={(e) => setData((d) => ({ ...d, dx: { ...d.dx, provisional: e.target.checked } }))}
                  className="h-4 w-4 accent-cyan-700"
                />
                ثبت به‌عنوان تشخیص پیش‌رو (Provisional) — تا تکمیل ارزیابی‌های بعدی
              </label>
              <Field label="ملاحظات تشخیصی" hint="معیارهای برآورده‌نشده، تشخیص‌های در دست بررسی، تناقض‌های بالینی" value={data.dx.notes} onChange={(v) => setData((d) => ({ ...d, dx: { ...d.dx, notes: v } }))} rows={3} />
            </div>
          </section>
        );
    }
  }

  const riskDanger = ["active_plan", "active_plan_means"].includes(data.risk.siLevel) || data.risk.hiLevel === "active" || data.risk.overall === "high";

  return (
    <div className="pb-28">
      {/* ─── هشدار زندهٔ پرچم قرمز — همیشه بالای فرم ─── */}
      {redFlagActive ? (
        <div className="mb-4 rounded-2xl border-2 border-red-400 bg-red-50 p-4">
          <p className="text-sm font-black text-red-800">
            پرچم قرمز ریسک در حال فعال‌سازی است — {rf.reasons.join("؛ ")}
          </p>
          <p className="mt-1 text-xs leading-6 text-red-600">
            با ذخیرهٔ فرم، پرچم قرمز روی پروندهٔ مراجع ثبت می‌شود، در بالای پرونده و نمای کل مراجعان نمایش داده می‌شود و
            یک هشدار بحرانی ایمنی ساخته می‌شود. مطابق پروتکل، این پرچم تا کاهش ریسک و ذخیرهٔ مجدد فرم فعال می‌ماند.
          </p>
        </div>
      ) : previouslyActive ? (
        <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-800">
          پرچم قرمز روی این پرونده فعال است ({initialRedFlag.note ?? ""}). اگر غربالگری ریسک را به‌روزرسانی‌اید، با
          ذخیرهٔ فرم و در صورت کاهش سطح ریسک، پرچم به‌صورت خودکار پایان می‌یابد.
        </div>
      ) : null}

      {error && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      {/* ─── نوار گام‌ها (Stepper) ─── */}
      <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {STEPS.map((s, i) => {
            const active = i === step;
            const done = i !== step && stepDone(s.key, data);
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => goto(i)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-bold transition ${
                  active
                    ? riskDanger && s.key === "risk"
                      ? "bg-red-600 text-white"
                      : "bg-cyan-700 text-white"
                    : done
                      ? "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      : "text-slate-500 hover:bg-slate-100"
                }`}
                title={s.label}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-black ${
                    active
                      ? "bg-white/20 text-white"
                      : done
                        ? "bg-emerald-200 text-emerald-900"
                        : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {faNum(i + 1)}
                </span>
                {s.short}
              </button>
            );
          })}
        </div>
        {/* نوار پیشرفت */}
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${redFlagActive ? "bg-red-500" : "bg-cyan-600"}`}
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] font-bold text-slate-400">
          {`گام ${faNum(step + 1)} از ${faNum(STEPS.length)} — ${STEPS[step].label}`}
          {dirty && <span className="ms-2 text-amber-600">• تغییرات ذخیره‌نشده</span>}
        </p>
      </div>

      {/* ─── محتوای گام فعلی ─── */}
      {stepContent()}

      {/* ─── نوار چسبان پایین: ناوبری و ذخیره ─── */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3">
          <button
            type="button"
            onClick={() => goto(step - 1)}
            disabled={step === 0}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
          >
            گام قبل
          </button>
          <button
            type="button"
            onClick={() => goto(step + 1)}
            disabled={step === STEPS.length - 1}
            className="rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
          >
            گام بعد
          </button>

          <div className="flex min-w-0 items-center gap-2 text-xs text-slate-400">
            <p className="hidden truncate sm:block">فرم پذیرش «{clientName}»</p>
            {updatedAtISO && <span className="hidden truncate md:inline">— آخرین ذخیره: {jDateTime(new Date(updatedAtISO))}</span>}
          </div>

          <button
            type="button"
            onClick={save}
            disabled={saving}
            className={`ms-auto rounded-xl px-8 py-3 font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-40 ${
              redFlagActive ? "bg-red-600 hover:bg-red-700" : "bg-cyan-700 hover:bg-cyan-800"
            }`}
          >
            {saving ? "در حال ذخیره…" : redFlagActive ? "ذخیره و فعال‌سازی پرچم قرمز" : "ذخیرهٔ فرم پذیرش"}
          </button>
        </div>
      </div>
    </div>
  );
}
