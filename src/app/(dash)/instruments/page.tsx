import { getCurrentTherapist } from "@/lib/session";
import { listInstruments } from "@/lib/queries";
import { logAudit } from "@/lib/audit";
import { SectionCard } from "@/components/ui";
import { INSTRUMENT_CATEGORIES, INSTRUMENT_TYPE_LABELS } from "@/lib/constants";
import { faNum } from "@/lib/fa";
import { Clock, FileText, Lock, ShieldCheck, Sparkles } from "lucide-react";

export const metadata = { title: "کتابخانه آزمون‌ها" };

const LICENSE_LABELS: Record<string, { label: string; chip: string }> = {
  free: { label: "آزاد برای استفاده بالینی", chip: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  commercial: { label: "تجاری — نیازمند توافق‌نامه", chip: "bg-amber-50 text-amber-700 border-amber-200" },
  restricted: { label: "محدود — نیازمند صلاحیت", chip: "bg-red-50 text-red-700 border-red-200" },
};

export default async function InstrumentsPage() {
  const t = await getCurrentTherapist();
  if (!t) return null;
  const instruments = await listInstruments();
  await logAudit({ actorId: t.id, actorRole: "therapist", action: "instruments_view", entity: "Instrument", meta: {} });

  const activeList = instruments.filter((i) => i.active);
  const lockedList = instruments.filter((i) => !i.active);

  const card = (i: (typeof instruments)[number], locked: boolean) => {
    const lic = LICENSE_LABELS[i.licenseStatus] ?? LICENSE_LABELS.free!;
    return (
      <SectionCard key={i.id} className={locked ? "opacity-80" : ""}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="flex flex-wrap items-center gap-2 text-base font-black text-slate-900">
              {i.titleFa}
              {locked && <Lock size={15} className="text-amber-600" aria-label="قفل مجوز" />}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              کد <span dir="ltr" className="font-mono font-bold">{i.code}</span> — نسخه{" "}
              {faNum(i.version)} — {INSTRUMENT_TYPE_LABELS[i.type] ?? i.type}
            </p>
          </div>
          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-bold ${lic.chip}`}>
            {lic.label}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1">
            <FileText size={13} /> {INSTRUMENT_CATEGORIES[i.category] ?? i.category}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1">
            <Sparkles size={13} /> {INSTRUMENT_TYPE_LABELS[i.type] ?? i.type}
          </span>
          {i.itemCount > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1">
              {faNum(i.itemCount)} سؤال
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-amber-700">
              آیتم‌ها بارگذاری نشده (قفل مجوز)
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1">
            <Clock size={13} /> حدود {faNum(i.estMinutes)} دقیقه
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1">
            <ShieldCheck size={13} /> {i.direction === "higher_better" ? "بیشتر = بهتر" : "کمتر = بهتر"}
          </span>
        </div>
        <p className="mt-3 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">
          {i.licenseNotes}
        </p>
        {locked && (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-bold leading-5 text-amber-800">
            گیت مجوز فعال است: این آزمون قابل ارسال به مراجع نیست و در فهرست ارسال ظاهر نمی‌شود.
          </p>
        )}
      </SectionCard>
    );
  };

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-black text-slate-900">کتابخانه آزمون‌ها</h1>
      <p className="-mt-3 text-sm text-slate-500">
        فهرست مقیاس‌های دوره‌ای و آزمون‌های تخصصی. ارسال هر آزمون فقط از پرونده مراجع انجام می‌شود و
        مراجع فقط آزمونی را می‌بیند که برایش ارسال شده است. برای آزمون‌های تخصصی، پس از تکمیل، پیش‌نویس
        تفسیر خودکار تولید می‌شود (بخش ۴.۶).
      </p>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
        <strong>توجه حقوقی (بخش ۹.۴ PRD):</strong> وضعیت مجوز و اعتباریابی نسخه فارسی هر مقیاس باید پیش از
        انتشار عملیاتی توسط مشاور بالینی و حقوقی نهایی شود. آزمون‌های تجاری یا بدون مجوز بدون توافق‌نامه ارائه
        نمی‌شوند و در همین سامانه قفل می‌مانند.
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {activeList.map((i) => card(i, false))}
      </div>

      {lockedList.length > 0 && (
        <>
          <h2 className="flex items-center gap-2 pt-2 text-base font-black text-slate-700">
            <Lock size={16} className="text-amber-600" /> آزمون‌های قفل‌شده (گیت مجوز)
          </h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {lockedList.map((i) => card(i, true))}
          </div>
        </>
      )}
    </div>
  );
}
