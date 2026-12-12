"use client";

import { useMemo, useState } from "react";
import {
  NOTE_FORMATS,
  emptyContent,
  isValidFormat,
  type NoteFormat,
  type NoteContent,
  type CbtNatRecord,
  type CbtHomeworkReview,
  type CbtRestructuring,
  type SoapContent,
  type DapContent,
  type CbtContent,
  type SchemaContent,
  type PsychodynamicContent,
  type ActContent,
} from "@/lib/notes";
import {
  COGNITIVE_DISTORTIONS,
  DEFENSE_LEVELS,
  SCHEMA_DOMAINS,
  SCHEMA_MODE_GROUPS,
  SCHEMA_TECHNIQUES,
  HEXAFLEX_DIMENSIONS,
  CCRT_WISH_CATEGORIES,
  CCRT_EXAMPLES,
  UNCONSCIOUS_TOPICS,
} from "@/lib/clinical-data";

/** ─── اجزای کمکی ────────────────────────────────────────────────────────── */

function TX({
  label,
  hint,
  value,
  onChange,
  rows = 4,
  disabled,
  confidential,
  placeholder,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  disabled?: boolean;
  confidential?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1 flex flex-wrap items-center gap-2 text-sm font-bold text-slate-700">
        {label}
        {confidential && (
          <span className="rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700">
            محرمانه — مخصوص سوپرویژن
          </span>
        )}
      </label>
      {hint && <p className="mb-1 text-[11px] leading-5 text-slate-400">{hint}</p>}
      <textarea
        dir="rtl"
        rows={rows}
        disabled={disabled}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-xl border px-4 py-2.5 text-sm leading-7 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100 ${
          confidential ? "border-violet-200 bg-violet-50/40" : "border-slate-300"
        } disabled:bg-slate-50 disabled:text-slate-400`}
      />
    </div>
  );
}

function ChipCheck({
  label,
  en,
  active,
  onToggle,
  disabled,
}: {
  label: string;
  en?: string;
  active: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-start transition disabled:cursor-not-allowed ${
        active
          ? "border-cyan-600 bg-cyan-50 ring-1 ring-cyan-200"
          : "border-slate-200 bg-white hover:border-slate-300"
      }`}
    >
      <span
        className={`mt-0.5 inline-block h-4 w-4 shrink-0 rounded border ${
          active ? "border-cyan-700 bg-cyan-700" : "border-slate-300 bg-white"
        }`}
      >
        {active && (
          <svg viewBox="0 0 16 16" className="h-full w-full fill-white">
            <path d="M6.5 11.3 3 7.8l1.2-1.2 2.3 2.3 5.3-5.3L13 4.8z" />
          </svg>
        )}
      </span>
      <span className="flex flex-col">
        <span className="text-[13px] font-medium leading-6 text-slate-700">{label}</span>
        {en && <span dir="ltr" className="text-[10px] leading-4 text-slate-400">{en}</span>}
      </span>
    </button>
  );
}

function Slider10({
  label,
  en,
  desc,
  value,
  onChange,
  disabled,
}: {
  label: string;
  en?: string;
  desc?: string;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  const fa = Math.round(value).toString().replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-bold text-slate-700">
          {label}
          {en && <span dir="ltr" className="ms-1 text-[10px] font-normal text-slate-400">{en}</span>}
        </p>
        <span className="rounded-lg bg-cyan-50 px-2 py-0.5 text-sm font-black text-cyan-800">{fa}</span>
      </div>
      {desc && <p className="mt-1 text-[11px] leading-5 text-slate-400">{desc}</p>}
      <input
        type="range"
        min={0}
        max={10}
        step={1}
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-cyan-700"
      />
    </div>
  );
}

/** ─── ویرایشگر یادداشت ──────────────────────────────────────────────────── */

export type EditingNote = {
  id: string;
  format: NoteFormat;
  sessionNo: number | null;
  content: NoteContent;
  signed: boolean;
};

export default function NoteEditor({
  clientId,
  note,
  suggestedSessionNo,
  onCancel,
  onSaved,
  onDeleted,
}: {
  clientId: string;
  note: EditingNote | null; // null = یادداشت جدید
  /** پیش‌فرض هوشمند شمارهٔ جلسه (بزرگ‌ترین شمارهٔ قبلی + ۱) */
  suggestedSessionNo?: number;
  onCancel: () => void;
  onSaved: (msg: string) => void;
  onDeleted: () => void;
}) {
  const isNew = note === null;
  const [format, setFormat] = useState<NoteFormat>(note?.format ?? "soap");
  const [chosen, setChosen] = useState<boolean>(!isNew); // برای یادداشت جدید ابتدا انتخاب قالب
  const [sessionNo, setSessionNo] = useState<string>(
    note?.sessionNo ? String(note.sessionNo) : suggestedSessionNo ? String(suggestedSessionNo) : ""
  );
  const [content, setContent] = useState<NoteContent>(
    note?.content ?? emptyContent("soap")
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const readOnly = Boolean(note?.signed);

  const c = content as unknown as Record<string, unknown>;

  const setField = (field: string, value: unknown) =>
    setContent((prev) => ({ ...(prev as Record<string, unknown>), [field]: value }) as NoteContent);

  const riskNoteValue = typeof c.riskNote === "string" ? c.riskNote : "";
  const riskActive = riskNoteValue.trim().length > 0;

  async function save(sign = false) {
    setSaving(true);
    setError(null);
    try {
      const payload = {
        format,
        sessionNo: sessionNo ? Number(sessionNo.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))) : null,
        content,
      };
      const res = isNew
        ? await fetch(`/api/clients/${clientId}/notes`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch(`/api/clients/${clientId}/notes/${note!.id}`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload),
          });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "ذخیره ناموفق بود");
        return;
      }
      if (sign) {
        const r2 = await fetch(`/api/clients/${clientId}/notes/${isNew ? body.noteId : note!.id}`, {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ sign: true }),
        });
        if (!r2.ok) {
          const e2 = await r2.json();
          setError(e2.error ?? "امضا ناموفق بود");
          return;
        }
      }
      onSaved(sign ? "یادداشت ذخیره و امضا شد." : "یادداشت ذخیره شد.");
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (isNew || !note) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/clients/${clientId}/notes/${note.id}`, { method: "DELETE" });
      if (!res.ok) {
        const b = await res.json();
        setError(b.error ?? "حذف ناموفق بود");
        return;
      }
      onDeleted();
    } finally {
      setSaving(false);
    }
  }

  // ─── قالب‌های محتوایی ───

  const soapFields = (
    <div className="space-y-4">
      <TX label="S — گزارش ذهنی مراجع (Subjective)" hint="شرح مراجع از وضعیت، خلق، رویدادها و تجربه‌های درونی — با زبان خودش" value={(c.s as string) ?? ""} onChange={(v) => setField("s", v)} disabled={readOnly} rows={5} />
      <TX label="O — مشاهدهٔ عینی درمانگر (Objective)" hint="مشاهده‌های قابل‌اندازه‌گیری: ظاهر، رفتار، تکلم، خلق/عاطفه، نتایج مقیاس‌ها (مثلاً PHQ-9 = ۱۴)" value={(c.o as string) ?? ""} onChange={(v) => setField("o", v)} disabled={readOnly} rows={5} />
      <TX label="A — ارزیابی بالینی (Assessment)" hint="قضاوت بالینی: تحلیل روند، تشخیص در حال بررسی، پیشرفت نسبت به اهداف" value={(c.a as string) ?? ""} onChange={(v) => setField("a", v)} disabled={readOnly} rows={5} />
      <TX label="P — طرح درمان (Plan)" hint="گام‌های بعدی: تکنیک‌ها، تکالیف، ارجاع، ارزیابی مجدد، زمان‌بندی جلسهٔ بعد" value={(c.p as string) ?? ""} onChange={(v) => setField("p", v)} disabled={readOnly} rows={5} />
    </div>
  );

  const dapFields = (
    <div className="space-y-4">
      <TX label="D — داده‌ها (Data)" hint="ترکیب گزارش ذهنی مراجع و مشاهده‌های عینی درمانگر + نمرهٔ مقیاس‌ها" value={(c.d as string) ?? ""} onChange={(v) => setField("d", v)} disabled={readOnly} rows={6} />
      <TX label="A — ارزیابی (Assessment)" value={(c.a as string) ?? ""} onChange={(v) => setField("a", v)} disabled={readOnly} rows={4} />
      <TX label="P — طرح (Plan)" value={(c.p as string) ?? ""} onChange={(v) => setField("p", v)} disabled={readOnly} rows={4} />
    </div>
  );

  const cbtFields = () => {
    const cbt = c as unknown as CbtContent;
    const agenda = Array.isArray(cbt.agenda) ? cbt.agenda : [];
    const hw = Array.isArray(cbt.homeworkReviews) ? cbt.homeworkReviews : [];
    const nats = Array.isArray(cbt.nats) ? cbt.nats : [];
    const re = Array.isArray(cbt.restructurings) ? cbt.restructurings : [];
    const distortions = Array.isArray(cbt.distortions) ? cbt.distortions : [];
    return (
      <div className="space-y-6">
        {/* دستور کار */}
        <div>
          <p className="mb-2 text-sm font-bold text-slate-700">دستور کار جلسه (Agenda Setting)</p>
          <div className="space-y-2">
            {agenda.map((a, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="rounded-lg bg-cyan-50 px-2 py-1 text-xs font-bold text-cyan-700">
                  {String(i + 1).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)])}
                </span>
                <input
                  dir="rtl"
                  disabled={readOnly}
                  value={a}
                  onChange={(e) => {
                    const next = [...agenda];
                    next[i] = e.target.value.slice(0, 200);
                    setField("agenda", next);
                  }}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-600 disabled:bg-slate-50"
                />
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => setField("agenda", agenda.filter((_, j) => j !== i))}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                >
                  حذف
                </button>
              </div>
            ))}
            {!readOnly && (
              <button
                type="button"
                onClick={() => setField("agenda", [...agenda, ""])}
                className="rounded-xl border border-dashed border-cyan-400 px-3 py-1.5 text-xs font-bold text-cyan-700 hover:bg-cyan-50"
              >
                + افزودن مورد به دستور کار
              </button>
            )}
          </div>
        </div>

        {/* بررسی تکلیف */}
        <div>
          <p className="mb-2 text-sm font-bold text-slate-700">بررسی تکلیف جلسهٔ قبل (Homework Review)</p>
          <div className="space-y-3">
            {hw.map((h, i) => (
              <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    dir="rtl"
                    disabled={readOnly}
                    value={h.assignment}
                    placeholder="تکلیف تعیین‌شده جلسهٔ قبل"
                    onChange={(e) => {
                      const next = [...hw];
                      next[i] = { ...h, assignment: e.target.value.slice(0, 200) };
                      setField("homeworkReviews", next);
                    }}
                    className="min-w-52 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-600 disabled:bg-slate-50"
                  />
                  <select
                    dir="rtl"
                    disabled={readOnly}
                    value={h.status}
                    onChange={(e) => {
                      const next = [...hw];
                      next[i] = { ...h, status: e.target.value as CbtHomeworkReview["status"] };
                      setField("homeworkReviews", next);
                    }}
                    className={`rounded-xl border px-3 py-2 text-[13px] font-bold outline-none disabled:bg-slate-50 ${
                      h.status === "completed"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : h.status === "none"
                          ? "border-red-200 bg-red-50 text-red-600"
                          : "border-amber-200 bg-amber-50 text-amber-700"
                    }`}
                  >
                    <option value="completed">انجام‌شده</option>
                    <option value="partial">بخشی انجام شد</option>
                    <option value="none">انجام نشد</option>
                  </select>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => setField("homeworkReviews", hw.filter((_, j) => j !== i))}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                  >
                    حذف
                  </button>
                </div>
                <input
                  dir="rtl"
                  disabled={readOnly}
                  value={h.reason}
                  placeholder={h.status === "completed" ? "دستاورد/ملاحظات" : "دلیل (موانع، فراموشی، اجتناب…)"}
                  onChange={(e) => {
                    const next = [...hw];
                    next[i] = { ...h, reason: e.target.value.slice(0, 200) };
                    setField("homeworkReviews", next);
                  }}
                  className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-[13px] outline-none focus:border-cyan-600 disabled:bg-slate-50"
                />
              </div>
            ))}
            {!readOnly && (
              <button
                type="button"
                onClick={() =>
                  setField("homeworkReviews", [...hw, { assignment: "", status: "completed", reason: "" }])
                }
                className="rounded-xl border border-dashed border-cyan-400 px-3 py-1.5 text-xs font-bold text-cyan-700 hover:bg-cyan-50"
              >
                + افزودن تکلیف
              </button>
            )}
          </div>
        </div>

        {/* ثبت افکار خودکار (NAT) */}
        <div>
          <p className="mb-1 text-sm font-bold text-slate-700">ثبت فکر خودکار (NAT Record)</p>
          <p className="mb-2 text-[11px] leading-5 text-slate-400">
            الگوی سه‌گانه استاندارد: موقعیت ← فکر خودکار ← هیجان (۰-۱۰۰) ← رفتار. مطابق ساختار Thought Record بک.
          </p>
          <div className="space-y-3">
            {nats.map((n, i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <input dir="rtl" disabled={readOnly} value={n.situation} placeholder="موقعیت (چه شد؟ کجا؟)" onChange={(e) => { const next = [...nats]; next[i] = { ...n, situation: e.target.value.slice(0, 300) }; setField("nats", next); }} className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-600 disabled:bg-slate-50" />
                  <input dir="rtl" disabled={readOnly} value={n.thought} placeholder="فکر خودکار (چه چیزی از ذهنم گذشت؟)" onChange={(e) => { const next = [...nats]; next[i] = { ...n, thought: e.target.value.slice(0, 400) }; setField("nats", next); }} className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-600 disabled:bg-slate-50" />
                  <input dir="rtl" disabled={readOnly} value={n.emotion} placeholder="هیجان (غم، اضطراب، خشم…)" onChange={(e) => { const next = [...nats]; next[i] = { ...n, emotion: e.target.value.slice(0, 120) }; setField("nats", next); }} className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-600 disabled:bg-slate-50" />
                  <div className="flex items-center gap-2">
                    <input dir="ltr" type="number" min={0} max={100} disabled={readOnly} value={n.intensity} placeholder="شدت ۰-۱۰۰" onChange={(e) => { const next = [...nats]; next[i] = { ...n, intensity: Number(e.target.value) || 0 }; setField("nats", next); }} className="w-28 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-600 disabled:bg-slate-50" />
                    <input dir="rtl" disabled={readOnly} value={n.behavior} placeholder="رفتار نتیجه (چه کردم؟)" onChange={(e) => { const next = [...nats]; next[i] = { ...n, behavior: e.target.value.slice(0, 300) }; setField("nats", next); }} className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-600 disabled:bg-slate-50" />
                  </div>
                </div>
                {!readOnly && (
                  <button type="button" onClick={() => setField("nats", nats.filter((_, j) => j !== i))} className="mt-2 rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-500 hover:bg-slate-50">
                    حذف ردیف
                  </button>
                )}
              </div>
            ))}
            {!readOnly && (
              <button
                type="button"
                onClick={() => setField("nats", [...nats, { situation: "", thought: "", emotion: "", intensity: 50, behavior: "" }] as CbtNatRecord[])}
                className="rounded-xl border border-dashed border-cyan-400 px-3 py-1.5 text-xs font-bold text-cyan-700 hover:bg-cyan-50"
              >
                + افزودن فکر خودکار
              </button>
            )}
          </div>
        </div>

        {/* خطاهای شناختی */}
        <div>
          <p className="mb-1 text-sm font-bold text-slate-700">خطاهای شناختی شناسایی‌شده (Cognitive Distortions)</p>
          <p className="mb-2 text-[11px] leading-5 text-slate-400">چک‌لیست رسمی ۱۳‌گانهٔ دیوید برنز (Burns)</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {COGNITIVE_DISTORTIONS.map((d) => (
              <ChipCheck
                key={d.value}
                label={d.label}
                en={d.en}
                active={distortions.includes(d.value)}
                disabled={readOnly}
                onToggle={() =>
                  setField(
                    "distortions",
                    distortions.includes(d.value)
                      ? distortions.filter((x) => x !== d.value)
                      : [...distortions, d.value]
                  )
                }
              />
            ))}
          </div>
        </div>

        {/* بازسازی شناختی */}
        <div>
          <p className="mb-1 text-sm font-bold text-slate-700">بازسازی شناختی (Cognitive Restructuring)</p>
          <p className="mb-2 text-[11px] leading-5 text-slate-400">
            آزمون واقعیت‌سنجی فکر: شواهد موافق ← شواهد مخالف ← فکر جایگزین متعادل ← اقدام جدید
          </p>
          <div className="space-y-3">
            {re.map((r, i) => (
              <div key={i} className="rounded-xl border border-slate-200 p-3">
                <input dir="rtl" disabled={readOnly} value={r.thought} placeholder="فکر خودکار زیر بررسی" onChange={(e) => { const next = [...re]; next[i] = { ...r, thought: e.target.value.slice(0, 300) }; setField("restructurings", next); }} className="mb-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold outline-none focus:border-cyan-600 disabled:bg-slate-50" />
                <div className="grid gap-2 sm:grid-cols-2">
                  <TX label="شواهد موافق این فکر" value={r.evidenceFor} onChange={(v) => { const next = [...re]; next[i] = { ...r, evidenceFor: v }; setField("restructurings", next); }} rows={2} disabled={readOnly} />
                  <TX label="شواهد مخالف این فکر" value={r.evidenceAgainst} onChange={(v) => { const next = [...re]; next[i] = { ...r, evidenceAgainst: v }; setField("restructurings", next); }} rows={2} disabled={readOnly} />
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <TX label="فکر جایگزین متعادل" value={r.alternative} onChange={(v) => { const next = [...re]; next[i] = { ...r, alternative: v }; setField("restructurings", next); }} rows={2} disabled={readOnly} />
                  <TX label="اقدام/آزمون رفتاری جدید" value={r.action} onChange={(v) => { const next = [...re]; next[i] = { ...r, action: v }; setField("restructurings", next); }} rows={2} disabled={readOnly} />
                </div>
                {!readOnly && (
                  <button type="button" onClick={() => setField("restructurings", re.filter((_, j) => j !== i))} className="mt-2 rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-500 hover:bg-slate-50">
                    حذف بازسازی
                  </button>
                )}
              </div>
            ))}
            {!readOnly && (
              <button
                type="button"
                onClick={() => setField("restructurings", [...re, { thought: "", evidenceFor: "", evidenceAgainst: "", alternative: "", action: "" }] as CbtRestructuring[])}
                className="rounded-xl border border-dashed border-cyan-400 px-3 py-1.5 text-xs font-bold text-cyan-700 hover:bg-cyan-50"
              >
                + افزودن بازسازی شناختی
              </button>
            )}
          </div>
        </div>

        <TX label="خلاصهٔ جلسه" value={cbt.sessionSummary ?? ""} onChange={(v) => setField("sessionSummary", v)} rows={3} disabled={readOnly} />
        <TX label="تکلیف جلسهٔ بعد (Next Homework)" value={cbt.nextHomework ?? ""} onChange={(v) => setField("nextHomework", v)} rows={2} disabled={readOnly} />
      </div>
    );
  };

  const schemaFields = () => {
    const sc = c as unknown as SchemaContent;
    const schemasActive = Array.isArray(sc.schemasActive) ? sc.schemasActive : [];
    const modesActive = Array.isArray(sc.modesActive) ? sc.modesActive : [];
    const techniques = Array.isArray(sc.techniques) ? sc.techniques : [];
    return (
      <div className="space-y-6">
        <div>
          <p className="mb-1 text-sm font-bold text-slate-700">طرحواره‌های فعال (۱۸ طرحوارهٔ نارسفرهنگی یانگ)</p>
          <p className="mb-2 text-[11px] leading-5 text-slate-400">مطابق مدل ۱۸‌گانه یانگ در ۵ حوزه</p>
          <div className="space-y-3">
            {SCHEMA_DOMAINS.map((domain) => (
              <div key={domain.key}>
                <p className="mb-1.5 text-[12px] font-bold text-slate-500">{domain.titleFa} <span dir="ltr" className="text-[10px] font-normal text-slate-400">({domain.titleEn})</span></p>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {domain.schemas.map((s) => (
                    <ChipCheck
                      key={s.value}
                      label={s.label}
                      en={s.en}
                      active={schemasActive.includes(s.value)}
                      disabled={readOnly}
                      onToggle={() =>
                        setField(
                          "schemasActive",
                          schemasActive.includes(s.value)
                            ? schemasActive.filter((x) => x !== s.value)
                            : [...schemasActive, s.value]
                        )
                      }
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-bold text-slate-700">مدهای فعال در جلسه (Modes)</p>
          <div className="space-y-3">
            {SCHEMA_MODE_GROUPS.map((g) => (
              <div key={g.key}>
                <p className="mb-1.5 text-[12px] font-bold text-slate-500">{g.titleFa}</p>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {g.modes.map((m) => (
                    <ChipCheck
                      key={m.value}
                      label={m.label}
                      en={m.en}
                      active={modesActive.includes(m.value)}
                      disabled={readOnly}
                      onToggle={() =>
                        setField(
                          "modesActive",
                          modesActive.includes(m.value)
                            ? modesActive.filter((x) => x !== m.value)
                            : [...modesActive, m.value]
                        )
                      }
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="max-w-md">
          <Slider10
            label="دسترس‌پذیری بزرگسال سالم (Healthy Adult)"
            en="0 = غایب / 10 = کاملاً برقرار"
            value={sc.healthyAdultAccess ?? 5}
            onChange={(v) => setField("healthyAdultAccess", v)}
            disabled={readOnly}
          />
          <div className="mt-2">
            <TX label="شرح وضعیت بزرگسال سالم" value={sc.healthyAdultNotes ?? ""} onChange={(v) => setField("healthyAdultNotes", v)} rows={2} disabled={readOnly} />
          </div>
        </div>

        <div>
          <p className="mb-2 text-sm font-bold text-slate-700">تکنیک‌های استفاده‌شده</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {SCHEMA_TECHNIQUES.map((t) => (
              <ChipCheck
                key={t.value}
                label={t.label}
                en={t.en}
                active={techniques.includes(t.value)}
                disabled={readOnly}
                onToggle={() =>
                  setField(
                    "techniques",
                    techniques.includes(t.value)
                      ? techniques.filter((x) => x !== t.value)
                      : [...techniques, t.value]
                  )
                }
              />
            ))}
          </div>
        </div>

        <TX label="شرح کار تجربی / بازوالدینی تصویری" hint="محتوای تصویر، گفت‌وگوی مدها، واکنش‌های هیجانی حین تکنیک" value={sc.imageryNotes ?? ""} onChange={(v) => setField("imageryNotes", v)} rows={3} disabled={readOnly} />
        <TX label="یادداشت جلسه" value={sc.sessionNotes ?? ""} onChange={(v) => setField("sessionNotes", v)} rows={3} disabled={readOnly} />
        <TX label="تکلیف طرحواره‌ای (مثلاً دفتر طرحواره / کارت)" value={sc.homework ?? ""} onChange={(v) => setField("homework", v)} rows={2} disabled={readOnly} />
      </div>
    );
  };

  const psyFields = () => {
    const pc = c as unknown as PsychodynamicContent;
    const defenses = Array.isArray(pc.defenses) ? pc.defenses : [];
    const topics = Array.isArray(pc.unconsciousTopics) ? pc.unconsciousTopics : [];
    return (
      <div className="space-y-6">
        <div>
          <p className="mb-2 text-sm font-bold text-slate-700">جایگاه‌های محتوای ناهشیار فعال</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {UNCONSCIOUS_TOPICS.map((u) => (
              <ChipCheck
                key={u.value}
                label={u.label}
                en={u.en}
                active={topics.includes(u.value)}
                disabled={readOnly}
                onToggle={() =>
                  setField(
                    "unconsciousTopics",
                    topics.includes(u.value) ? topics.filter((x) => x !== u.value) : [...topics, u.value]
                  )
                }
              />
            ))}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <TX label="خواب و رؤیا (Dreams)" hint="محتوای آشکار، تداعی‌ها، نقش‌های رؤیا" value={pc.dreams ?? ""} onChange={(v) => setField("dreams", v)} rows={3} disabled={readOnly} />
          <TX label="لغزش‌های کلامی و پاراپراکسیس‌ها" value={pc.slips ?? ""} onChange={(v) => setField("slips", v)} rows={3} disabled={readOnly} />
          <TX label="خیال‌پردازی و تصورات" value={pc.fantasies ?? ""} onChange={(v) => setField("fantasies", v)} rows={3} disabled={readOnly} />
          <TX label="مواد تداعی آزاد" value={pc.freeAssociation ?? ""} onChange={(v) => setField("freeAssociation", v)} rows={3} disabled={readOnly} />
        </div>

        <div>
          <p className="mb-1 text-sm font-bold text-slate-700">سازوکارهای دفاعی مشاهده‌شده (Vaillant)</p>
          <p className="mb-2 text-[11px] leading-5 text-slate-400">
            سلسله‌مراتب چهارسطحی: بلوغ ← روان‌رنجی ← نابالغ ← پاتولوژیک. ثبت سطحِ غالب و دفاع‌های فعال.
          </p>
          <div className="space-y-3">
            {DEFENSE_LEVELS.map((lvl) => (
              <div key={lvl.key}>
                <p className="mb-1 text-[12px] font-bold text-slate-500">
                  {lvl.titleFa} <span dir="ltr" className="text-[10px] font-normal text-slate-400">({lvl.titleEn})</span>
                  <span className="ms-1 font-normal text-slate-400">— {lvl.hint}</span>
                </p>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {lvl.options.map((o) => (
                    <ChipCheck
                      key={o.value}
                      label={o.label}
                      en={o.en}
                      active={defenses.includes(o.value)}
                      disabled={readOnly}
                      onToggle={() =>
                        setField(
                          "defenses",
                          defenses.includes(o.value) ? defenses.filter((x) => x !== o.value) : [...defenses, o.value]
                        )
                      }
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <TX label="تحلیل دفاع‌ها و ساختار شخصیت" hint="دفاع غالب، سطح کارکرد، تغییر دفاع‌ها در طول جلسه" value={pc.defenseNotes ?? ""} onChange={(v) => setField("defenseNotes", v)} rows={3} disabled={readOnly} />

        <div className="grid gap-4 lg:grid-cols-2">
          <TX label="انتقال (Transference)" hint="الگوی رابطهٔ مراجع با درمانگر در جلسه — بازآفرینی شیءهای اولیه" value={pc.transference ?? ""} onChange={(v) => setField("transference", v)} rows={4} disabled={readOnly} />
          <TX label="ضدانتقال (Countertransference)" hint="واکنش‌های هیجانی درمانگر — برای استفاده در سوپرویژن" value={pc.countertransference ?? ""} onChange={(v) => setField("countertransference", v)} rows={4} disabled={readOnly} confidential />
        </div>

        {/* CCRT */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
          <p className="mb-1 text-sm font-bold text-slate-700">CCRT — تمِ مرکزی تعارض روابط (Luborsky)</p>
          <p className="mb-3 text-[11px] leading-5 text-slate-400">
            ساختار استاندارد سه‌بخشی: آرزو (Wish) ← واکنش دیگری (Response of Other) ← واکنش خود (Response of Self)
          </p>
          <div className="grid gap-4 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-[13px] font-bold text-slate-600">آرزو (W)</label>
              <select
                dir="rtl"
                disabled={readOnly}
                value={pc.ccrtWish ?? ""}
                onChange={(e) => setField("ccrtWish", e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-600 disabled:bg-slate-50"
              >
                <option value="">— انتخاب دستهٔ آرزو —</option>
                {CCRT_WISH_CATEGORIES.map((w) => (
                  <option key={w.value} value={w.value}>{w.label}</option>
                ))}
              </select>
              <input
                dir="rtl"
                disabled={readOnly}
                value={pc.ccrtWishText ?? ""}
                placeholder="صورت‌بندی آزاد آرزو (اختیاری)"
                onChange={(e) => setField("ccrtWishText", e.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-[13px] outline-none focus:border-cyan-600 disabled:bg-slate-50"
              />
            </div>
            <TX label="واکنش دیگری (RO)" hint={CCRT_EXAMPLES.roExamplesFa.join(" / ")} value={pc.ccrtResponseOther ?? ""} onChange={(v) => setField("ccrtResponseOther", v)} rows={3} disabled={readOnly} />
            <TX label="واکنش خود (RS)" hint={CCRT_EXAMPLES.rsExamplesFa.join(" / ")} value={pc.ccrtResponseSelf ?? ""} onChange={(v) => setField("ccrtResponseSelf", v)} rows={3} disabled={readOnly} />
          </div>
        </div>

        <TX label="یادداشت فرایند جلسه" value={pc.sessionNotes ?? ""} onChange={(v) => setField("sessionNotes", v)} rows={3} disabled={readOnly} />
      </div>
    );
  };

  const actFields = () => {
    const ac = c as unknown as ActContent;
    const hexaflex = (typeof ac.hexaflex === "object" && ac.hexaflex !== null ? ac.hexaflex : {}) as Record<string, number>;
    return (
      <div className="space-y-6">
        <div>
          <p className="mb-1 text-sm font-bold text-slate-700">ارزیابی Hexaflex (۰ تا ۱۰)</p>
          <p className="mb-3 text-[11px] leading-5 text-slate-400">
            شش فرآیند انعطاف‌پذیری روان‌شناختی (Hayes, Strosahl & Wilson) — درجهٔ برقراری هر فرآیند برای مراجع
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {HEXAFLEX_DIMENSIONS.map((h) => (
              <Slider10
                key={h.value}
                label={h.label}
                en={h.en}
                desc={h.desc}
                value={hexaflex[h.value] ?? 5}
                onChange={(v) => setField("hexaflex", { ...hexaflex, [h.value]: v })}
                disabled={readOnly}
              />
            ))}
          </div>
        </div>
        <TX label="تحلیل Hexaflex" hint="بُعد ضعیف برتر، الگوی تجربه‌گریزی، تغییر نسبت به جلسهٔ قبل" value={ac.hexaflexNotes ?? ""} onChange={(v) => setField("hexaflexNotes", v)} rows={3} disabled={readOnly} />
        <TX label="کار روی ارزش‌ها (Values Clarification)" hint="ارزش‌های شناسایی‌شده، حوزه‌های زندگی، جهت‌گیری انتخاب‌شده" value={ac.valuesWork ?? ""} onChange={(v) => setField("valuesWork", v)} rows={3} disabled={readOnly} />
        <TX label="موانع و تجربه‌گریزی" hint="هم‌جوشی، اجتناب، دلیل‌تراشی، لایهٔ «اما من…»" value={ac.barriers ?? ""} onChange={(v) => setField("barriers", v)} rows={3} disabled={readOnly} />
        <TX label="تمرین‌های ذهن‌آگاهی / گسست انجام‌شده" hint="مثلاً: برگ‌های رودخانه، ناظر صندلی، تنفس" value={ac.exercises ?? ""} onChange={(v) => setField("exercises", v)} rows={2} disabled={readOnly} />
        <TX label="یادداشت جلسه" value={ac.sessionNotes ?? ""} onChange={(v) => setField("sessionNotes", v)} rows={3} disabled={readOnly} />
        <TX label="تکلیف ACT" hint="مثلاً: ثبت ارزش-اقدام روزانه، تمرین گسست روزانه" value={ac.homework ?? ""} onChange={(v) => setField("homework", v)} rows={2} disabled={readOnly} />
      </div>
    );
  };

  const fmtDef = NOTE_FORMATS.find((f) => f.value === format);
  const hasRiskNote = format === "soap" || format === "dap" || format === "cbt" || format === "schema" || format === "psychodynamic" || format === "act";

  // ─── انتخاب قالب برای یادداشت جدید ───
  if (!chosen) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="mb-1 text-base font-black text-slate-900">یادداشت جدید — انتخاب قالب</h3>
        <p className="mb-4 text-sm text-slate-500">قالب یادداشت را مطابق رویکرد درمانی این جلسه انتخاب کنید.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NOTE_FORMATS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => {
                setFormat(f.value);
                setContent(emptyContent(f.value));
                setChosen(true);
              }}
              className={`rounded-2xl border p-4 text-start transition ${
                format === f.value
                  ? "border-cyan-600 bg-cyan-50"
                  : "border-slate-200 bg-white hover:border-cyan-300 hover:bg-cyan-50/40"
              }`}
            >
              <p className="text-sm font-black text-slate-800">{f.labelFa}</p>
              <p dir="ltr" className="text-[11px] text-slate-400">{f.en}</p>
              <p className="mt-2 text-[12px] leading-5 text-slate-500">{f.desc}</p>
            </button>
          ))}
        </div>
        <button onClick={onCancel} className="mt-4 rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">
          انصراف
        </button>
      </div>
    );
  }

  return (
    <div className={`space-y-4 rounded-2xl border-2 bg-white p-6 shadow-sm ${riskActive && !readOnly ? "border-red-200" : "border-slate-200"}`}>
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 pb-3">
        <h3 className="text-base font-black text-slate-900">
          {isNew ? "ثبت یادداشت جدید" : readOnly ? "مشاهدهٔ یادداشت" : "ویرایش یادداشت"}
        </h3>
        <span className="rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 text-xs font-bold text-cyan-800">
          {fmtDef?.labelFa}
        </span>
        <div className="ms-auto flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-slate-600">
            شمارهٔ جلسه
            <input
              dir="ltr"
              inputMode="numeric"
              disabled={readOnly}
              value={sessionNo}
              onChange={(e) => setSessionNo(e.target.value.replace(/[^\d۰-۹]/g, "").slice(0, 4))}
              placeholder="مثلاً ۵"
              className="w-20 rounded-xl border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-cyan-600 disabled:bg-slate-50"
            />
          </label>
          {note?.signed && (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
              امضاشده — فقط‌خواندنی
            </span>
          )}
        </div>
      </div>

      {/* بدنهٔ قالب */}
      {format === "soap" && soapFields}
      {format === "dap" && dapFields}
      {format === "cbt" && cbtFields()}
      {format === "schema" && schemaFields()}
      {format === "psychodynamic" && psyFields()}
      {format === "act" && actFields()}

      {/* بند ریسک مشترک */}
      {hasRiskNote && (
        <div className={`rounded-2xl border p-4 ${riskActive ? "border-red-300 bg-red-50/60" : "border-slate-200 bg-slate-50/60"}`}>
          <TX
            label="نکتهٔ پرخطر این جلسه (Risk Note)"
            hint="افکار/رفتار پرخطر جدید، تغییر در طرح ایمنی، نیاز به تماس اضطراری — اگر این بند پر شود، پرچم قرمز پرونده فعال می‌شود."
            value={riskNoteValue}
            onChange={(v) => setField("riskNote", v)}
            rows={2}
            disabled={readOnly}
          />
          {riskActive && (
            <p className="mt-2 text-xs font-bold text-red-700">
              با ذخیرهٔ این یادداشت، پرچم قرمز ریسک روی پروندهٔ مراجع فعال می‌شود.
            </p>
          )}
        </div>
      )}

      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}

      {!readOnly && (
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <button
            onClick={() => save(false)}
            disabled={saving}
            className="rounded-xl bg-cyan-700 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-cyan-800 disabled:opacity-40"
          >
            {saving ? "در حال ذخیره…" : "ذخیرهٔ یادداشت"}
          </button>
          <button
            onClick={() => save(true)}
            disabled={saving}
            className="rounded-xl border border-emerald-600 px-6 py-2.5 text-sm font-bold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-40"
          >
            ذخیره و امضا
          </button>
          {!isNew && (
            <button
              onClick={remove}
              disabled={saving}
              className="rounded-xl border border-red-200 px-4 py-2.5 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-40"
            >
              حذف یادداشت
            </button>
          )}
          <button onClick={onCancel} className="ms-auto rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50">
            بستن
          </button>
        </div>
      )}
    </div>
  );
}
