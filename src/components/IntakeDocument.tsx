/**
 * سند بالینی فرم پذیرش — نمای «نمایش» (فقط‌خواندنی)
 * جدا از حالت ویرایش (ویزارد)؛ ظاهر سندگونه برای مرور سریع، چاپ و بازبینی.
 * کامپوننت سروری — بدون state.
 */

import type { ReactNode } from "react";
import type { IntakeData } from "@/lib/intake";
import {
  MSE_SECTIONS,
  SI_LEVELS,
  HI_LEVELS,
  NSSI_STATUS,
  RISK_OVERALL_LEVELS,
  SUBSTANCE_CATEGORIES,
  SUBSTANCE_STATUS_OPTIONS,
} from "@/lib/clinical-data";
import { faNum } from "@/lib/fa";

/** ردیف «برچسب: مقدار» — ردیف‌های خالی حذف می‌شوند تا سند تمیز بماند */
function Row({ label, value, dir }: { label: string; value: string; dir?: "ltr" | "rtl" }) {
  if (!value || !value.trim()) return null;
  return (
    <div className="grid grid-cols-1 gap-1 border-b border-slate-100 py-2.5 last:border-0 sm:grid-cols-[190px_1fr] sm:gap-4">
      <p className="text-xs font-bold leading-6 text-slate-400">{label}</p>
      <p dir={dir ?? "rtl"} className="whitespace-pre-wrap text-[13.5px] leading-7 text-slate-800">{value}</p>
    </div>
  );
}

/** چیپ سطح ریسک با رنگ‌بندی ایمنی */
function RiskChip({ level, tone }: { level: string; tone: "good" | "warn" | "danger" }) {
  const cls =
    tone === "danger"
      ? "border-red-300 bg-red-50 text-red-800"
      : tone === "warn"
        ? "border-amber-300 bg-amber-50 text-amber-800"
        : "border-emerald-300 bg-emerald-50 text-emerald-800";
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-[13px] font-bold ${cls}`}>
      {level}
    </span>
  );
}

/** سربرگ شماره‌دار بخش سند */
function DocSection({ n, title, en, children, tone = "default" }: { n: number; title: string; en?: string; children: ReactNode; tone?: "default" | "danger" }) {
  return (
    <section className={`scroll-mt-24 border-b border-slate-100 px-5 py-6 last:border-0 sm:px-8 ${tone === "danger" ? "bg-red-50/40" : ""}`}>
      <h2 className="mb-3 flex flex-wrap items-center gap-2 text-[15px] font-black text-slate-900">
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-black ${
            tone === "danger" ? "bg-red-600 text-white" : "bg-slate-900 text-white"
          }`}
        >
          {faNum(n)}
        </span>
        {title}
        {en && <span dir="ltr" className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-500">{en}</span>}
      </h2>
      {children}
    </section>
  );
}

const siTone = (v: string): "good" | "warn" | "danger" =>
  v === "none" ? "good" : v === "passive" || v === "active" ? "warn" : "danger";
const overallTone = (v: string): "good" | "warn" | "danger" =>
  v === "low" ? "good" : v === "moderate" ? "warn" : "danger";
const nssiTone = (v: string): "good" | "warn" | "danger" =>
  v === "none" ? "good" : v === "past" ? "warn" : "danger";

function labelOf(list: { value: string; label: string }[], v: string): string {
  return list.find((x) => x.value === v)?.label ?? v;
}

export default function IntakeDocument({ data, redFlagActive }: { data: IntakeData; redFlagActive: boolean }) {
  const r = data.risk;
  const usedSubstances = SUBSTANCE_CATEGORIES.filter((c) => data.substances[c.key]);
  const hpi = data.hpi;
  const mseKeys = Object.keys(data.mse);

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* سربرگ سند */}
      <header className="border-b border-slate-200 bg-slate-50/70 px-5 py-4 sm:px-8">
        <p className="text-sm font-black text-slate-800">سند ارزیابی بالینی اولیه — ProIntake v{faNum(data.version)}</p>
        <p className="mt-1 text-[11px] leading-5 text-slate-500">
          این سند بخشی از پروندهٔ بالینی مراجع است؛ مطابق ساختار استاندارد CC / HPI / Risk (C-SSRS) / MSE / History / DSM-5-TR-ICD-11
          تنظیم شده و تنها برای استفادهٔ حرفه‌ای درمانگر است.
        </p>
        {/* خلاصهٔ سریع — چشم درمانگر در نگاه اول به همین سه چیپ نیاز دارد (بازبینی مرحله ۱: E-2) */}
        {(data.cc.trim() || data.hpi.severity || r.overall !== "low" || data.dx.primaryCode) && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {data.cc.trim() && (
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-3 py-1 text-[12px] font-bold text-cyan-800">
                <span className="shrink-0 rounded-md bg-white/70 px-1 font-mono text-[10px]">CC</span>
                <span className="truncate">{data.cc.trim()}</span>
              </span>
            )}
            {data.hpi.severity && (
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[12px] font-bold text-slate-700">
                شدت: {data.hpi.severity}
                {data.hpi.course && <span className="font-normal text-slate-400"> — سیر: {data.hpi.course}</span>}
              </span>
            )}
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-[12px] font-bold text-slate-700">
              ریسک کلی: <RiskChip level={labelOf(RISK_OVERALL_LEVELS, r.overall)} tone={overallTone(r.overall)} />
            </span>
            {data.dx.primaryLabel && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-[12px] font-bold text-violet-800">
                تشخیص: {data.dx.primaryLabel}
                {data.dx.provisional && <span className="font-normal text-violet-500">(پیش‌رو)</span>}
              </span>
            )}
          </div>
        )}
      </header>

      {/* ۱ — شکایت اصلی */}
      <DocSection n={1} title="شکایت اصلی" en="CC">
        {data.cc.trim() ? (
          <blockquote className="rounded-xl border-e-4 border-cyan-600 bg-slate-50 px-4 py-3 text-[15px] font-medium leading-8 text-slate-800">
            «{data.cc}»
          </blockquote>
        ) : (
          <p className="text-sm text-slate-400">ثبت نشده است.</p>
        )}
      </DocSection>

      {/* ۲ — شرح حال فعلی */}
      <DocSection n={2} title="شرح حال فعلی" en="HPI">
        {(hpi.onset || hpi.duration || hpi.severity || hpi.course || hpi.aggravating || hpi.relieving || hpi.impactWork || hpi.impactAcademic || hpi.impactInterpersonal || hpi.notes) ? (
          <div>
            {(hpi.severity || hpi.course) && (
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {hpi.severity && (
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-[13px] font-bold text-slate-700">
                    شدت: {hpi.severity}
                  </span>
                )}
                {hpi.course && (
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-[13px] font-bold text-slate-700">
                    سیر: {hpi.course}
                  </span>
                )}
              </div>
            )}
            <Row label="شروع و محرک (Onset)" value={hpi.onset} />
            <Row label="مدت (Duration)" value={hpi.duration} />
            <Row label="عوامل تشدیدکننده" value={hpi.aggravating} />
            <Row label="عوامل کاهنده" value={hpi.relieving} />
            <Row label="تأثیر بر شغل" value={hpi.impactWork} />
            <Row label="تأثیر بر تحصیل" value={hpi.impactAcademic} />
            <Row label="تأثیر بر روابط" value={hpi.impactInterpersonal} />
            <Row label="یادداشت تکمیلی" value={hpi.notes} />
          </div>
        ) : (
          <p className="text-sm text-slate-400">ثبت نشده است.</p>
        )}
      </DocSection>

      {/* ۳ — ارزیابی ریسک */}
      <DocSection n={3} title="ارزیابی ریسک" en="RISK · C-SSRS" tone={redFlagActive ? "danger" : "default"}>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-slate-100 bg-white/70 px-4 py-3">
            <div>
              <p className="mb-1 text-[11px] font-bold text-slate-400">افکار خودکشی</p>
              <RiskChip level={labelOf(SI_LEVELS, r.siLevel)} tone={siTone(r.siLevel)} />
            </div>
            <div>
              <p className="mb-1 text-[11px] font-bold text-slate-400">آسیب به دیگران</p>
              <RiskChip level={labelOf(HI_LEVELS, r.hiLevel)} tone={r.hiLevel === "none" ? "good" : r.hiLevel === "passive" ? "warn" : "danger"} />
            </div>
            <div>
              <p className="mb-1 text-[11px] font-bold text-slate-400">NSSI</p>
              <RiskChip level={labelOf(NSSI_STATUS, r.nssi)} tone={nssiTone(r.nssi)} />
            </div>
            <div>
              <p className="mb-1 text-[11px] font-bold text-slate-400">ارزیابی کلی درمانگر</p>
              <RiskChip level={labelOf(RISK_OVERALL_LEVELS, r.overall)} tone={overallTone(r.overall)} />
            </div>
          </div>

          {redFlagActive && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] font-bold leading-6 text-red-800">
              پرچم قرمز ریسک روی پرونده فعال است — وضعیت ایمنی در هر جلسه مجدد ارزیابی شود.
            </p>
          )}

          {r.attemptsCount.trim() && (
            <div className="rounded-xl border border-slate-100 bg-white/70 px-4 py-3">
              <p className="text-[11px] font-bold text-slate-400">سابقهٔ اقدام به خودکشی</p>
              <p className="mt-1 text-[13.5px] leading-7 text-slate-800">
                تعداد: <span className="font-bold">{faNum(r.attemptsCount)}</span>
                {r.attemptsMethods.trim() && <> — روش‌ها: {r.attemptsMethods}</>}
                {r.attemptsLastDate.trim() && <> — آخرین اقدام: {r.attemptsLastDate}</>}
              </p>
            </div>
          )}

          <Row label="جزئیات افکار خودکشی" value={r.siDetail} />
          <Row label="جزئیات افکار آسیب به دیگران" value={r.hiDetail} />
          <Row label="جزئیات NSSI" value={r.nssiDetail} />
          <Row label="عوامل حفاظتی" value={r.protective} />
          <Row label="طرح ایمنی" value={r.safetyPlan} />
        </div>
      </DocSection>

      {/* ۴ — معاینهٔ وضعیت روانی */}
      <DocSection n={4} title="معاینهٔ وضعیت روانی" en="MSE">
        {mseKeys.length === 0 && !data.mseNotes.trim() ? (
          <p className="text-sm text-slate-400">ثبت نشده است.</p>
        ) : (
          <>
            <div className="grid gap-2.5 lg:grid-cols-2">
              {MSE_SECTIONS.filter((sec) => (data.mse[sec.key] ?? []).length > 0).map((sec) => {
                const sel = data.mse[sec.key] ?? [];
                return (
                  <div key={sec.key} className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3">
                    <p className="mb-1.5 flex items-center gap-2 text-xs font-black text-slate-600">
                      {sec.titleFa}
                      <span dir="ltr" className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-normal text-slate-400">{sec.titleEn}</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {sel.map((v) => {
                        const o = sec.options.find((x) => x.value === v);
                        const danger = ["si", "hi"].includes(v);
                        return (
                          <span
                            key={v}
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-bold ${
                              danger ? "border-red-200 bg-red-50 text-red-700" : "border-slate-200 bg-white text-slate-700"
                            }`}
                          >
                            {o?.label ?? v}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            {(() => {
              const emptyList = MSE_SECTIONS.filter((sec) => (data.mse[sec.key] ?? []).length === 0);
              if (emptyList.length === 0) return null;
              return (
                <p className="mt-2.5 text-[11px] leading-6 text-slate-400">
                  حوزه‌های بدون گزینهٔ ثبت‌شده: {emptyList.map((s) => s.titleFa).join("، ")}
                </p>
              );
            })()}
            {data.mseNotes.trim() && (
              <div className="mt-3 rounded-xl bg-slate-50 px-4 py-3">
                <p className="text-xs font-bold text-slate-400">یادداشت توصیفی</p>
                <p className="mt-1 whitespace-pre-wrap text-[13.5px] leading-7 text-slate-800">{data.mseNotes}</p>
              </div>
            )}
          </>
        )}
      </DocSection>

      {/* ۵ — سابقه‌ها */}
      <DocSection n={5} title="سابقهٔ روان‌پزشکی و پزشکی" en="History">
        {(data.psychHistory.hospitalizations || data.psychHistory.priorTherapy || data.psychHistory.priorMeds || data.psychHistory.trauma || data.psychHistory.familyHistory || data.medicalHistory.chronicIllness || data.medicalHistory.currentMeds || data.medicalHistory.allergies || data.medicalHistory.notes) ? (
          <div className="grid gap-x-8 lg:grid-cols-2">
            <div>
              <p className="mb-1 text-xs font-black text-cyan-800">روان‌پزشکی و روان‌درمانی</p>
              <Row label="بستری روان‌پزشکی" value={data.psychHistory.hospitalizations} />
              <Row label="روان‌درمانی قبلی" value={data.psychHistory.priorTherapy} />
              <Row label="داروهای روان‌پزشکی" value={data.psychHistory.priorMeds} />
              <Row label="تروما / آزار / طرد" value={data.psychHistory.trauma} />
              <Row label="سابقهٔ خانوادگی" value={data.psychHistory.familyHistory} />
            </div>
            <div>
              <p className="mb-1 text-xs font-black text-cyan-800">پزشکی</p>
              <Row label="بیماری‌های مزمن" value={data.medicalHistory.chronicIllness} />
              <Row label="داروهای فعلی" value={data.medicalHistory.currentMeds} />
              <Row label="حساسیت دارویی" value={data.medicalHistory.allergies} />
              <Row label="سایر مطالب پزشکی" value={data.medicalHistory.notes} />
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-400">ثبت نشده است.</p>
        )}
      </DocSection>

      {/* ۶ — مصرف مواد */}
      <DocSection n={6} title="تاریخچهٔ مصرف مواد" en="Substances">
        {usedSubstances.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-400">
                  <th className="py-2 text-start font-bold">ماده</th>
                  <th className="py-2 text-start font-bold">وضعیت</th>
                  <th className="py-2 text-start font-bold">بسامد</th>
                  <th className="py-2 text-start font-bold">آخرین مصرف</th>
                </tr>
              </thead>
              <tbody>
                {usedSubstances.map((cat) => {
                  const s = data.substances[cat.key];
                  return (
                    <tr key={cat.key} className="border-b border-slate-100">
                      <td className="py-2.5 font-bold text-slate-700">{cat.label}</td>
                      <td className="py-2.5">
                        <span className={`rounded-full border px-2.5 py-0.5 text-[12px] font-bold ${
                          s.status === "dependent"
                            ? "border-red-200 bg-red-50 text-red-700"
                            : s.status === "occasional" || s.status === "regular"
                              ? "border-amber-200 bg-amber-50 text-amber-700"
                              : "border-slate-200 bg-slate-50 text-slate-600"
                        }`}>
                          {labelOf(SUBSTANCE_STATUS_OPTIONS, s.status)}
                        </span>
                      </td>
                      <td className="py-2.5 text-[13px] text-slate-700">{s.frequency || "—"}</td>
                      <td className="py-2.5 text-[13px] text-slate-700">{s.lastUse || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-slate-400">مصرفی برای هیچ‌یک از دسته‌های استاندارد ثبت نشده است.</p>
        )}
      </DocSection>

      {/* ۷ — تشخیص */}
      <DocSection n={7} title="تشخیص" en="DSM-5-TR · ICD-11">
        {data.dx.primaryCode || data.dx.ruleOutCode || data.dx.notes.trim() ? (
          <div className="space-y-3">
            {data.dx.primaryCode && (
              <div className="rounded-xl border-2 border-cyan-600/40 bg-cyan-50/50 px-4 py-3.5">
                <p className="text-[11px] font-black text-cyan-800">تشخیص اصلی{data.dx.provisional ? " (پیش‌رو — Provisional)" : ""}</p>
                <p className="mt-1 text-[15px] font-black text-slate-900">{data.dx.primaryLabel}</p>
                <p className="mt-2 flex flex-wrap items-center gap-2">
                  <span dir="ltr" className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-xs font-bold text-slate-700">
                    DSM-5-TR / ICD-10-CM: {data.dx.primaryCode}
                  </span>
                  {data.dx.primaryIcd11 && (
                    <span dir="ltr" className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-xs font-bold text-slate-700">
                      ICD-11 (WHO): {data.dx.primaryIcd11}
                    </span>
                  )}
                </p>
              </div>
            )}
            {data.dx.ruleOutCode && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5">
                <p className="text-[11px] font-black text-slate-500">تشخیص افتراقی (Rule-out)</p>
                <p className="mt-1 text-sm font-bold text-slate-800">{data.dx.ruleOutLabel}</p>
                <p className="mt-2 flex flex-wrap items-center gap-2">
                  <span dir="ltr" className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-xs font-bold text-slate-600">
                    ICD-10-CM: {data.dx.ruleOutCode}
                  </span>
                  {data.dx.ruleOutIcd11 && (
                    <span dir="ltr" className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-xs font-bold text-slate-600">
                      ICD-11: {data.dx.ruleOutIcd11}
                    </span>
                  )}
                </p>
              </div>
            )}
            <Row label="ملاحظات تشخیصی" value={data.dx.notes} />
          </div>
        ) : (
          <p className="text-sm text-slate-400">تشخیصی ثبت نشده است.</p>
        )}
      </DocSection>
    </article>
  );
}
