import { faNum } from "@/lib/fa";
import { BAND_STYLES, CASELOAD_STATUS } from "@/lib/bands";
import type { BandColor } from "@/lib/scoring";

/** چیپ وضعیت مراجع در نمای کل مراجعان */
export function StatusChip({ statusKey }: { statusKey: string }) {
  const s = CASELOAD_STATUS[statusKey as keyof typeof CASELOAD_STATUS];
  if (!s) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${s.chip}`}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: s.dot }} />
      {s.label}
    </span>
  );
}

/** باند شدت (خفیف/متوسط/شدید) */
export function BandBadge({ band }: { band: { key: string; label: string; color: string } | null }) {
  if (!band) return <span className="text-xs text-slate-400">—</span>;
  const style = BAND_STYLES[band.color as BandColor] ?? BAND_STYLES.slate;
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold ${style.chip}`}>
      {band.label}
    </span>
  );
}

/** نشانگر تغییر نسبت به نوبت قبل */
export function DeltaBadge({ change, direction }: { change: number | null; direction: string }) {
  if (change === null || change === undefined) {
    return <span className="text-xs text-slate-400">نوبت اول</span>;
  }
  const zero = change === 0;
  const improving = direction === "lower_better" ? change < 0 : change > 0;
  const cls = zero
    ? "bg-slate-100 text-slate-500 border-slate-200"
    : improving
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : "bg-red-50 text-red-700 border-red-200";
  const arrow = zero ? "" : improving ? "↓" : "↑";
  return (
    <span dir="ltr" className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${cls}`}>
      {zero ? "بدون تغییر" : `${arrow} ${faNum(Math.abs(change))}`}
    </span>
  );
}

/** نشانگر شاخص تغییر قابل‌اعتماد (RCI) — فاز ۱ (۶.۲) */
export function RciBadge({ rci, reliable }: { rci: number | null; reliable: boolean }) {
  if (rci === null || rci === undefined) {
    return <span className="text-[10px] text-slate-300">RCI: بدون پارامتر</span>;
  }
  const faRci = Math.abs(rci)
    .toFixed(2)
    .replace(".", "٫")
    .replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
  return (
    <span
      dir="ltr"
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
        reliable ? "border-violet-200 bg-violet-50 text-violet-700" : "border-slate-200 bg-slate-50 text-slate-400"
      }`}
      title="شاخص تغییر قابل‌اعتماد (Reliable Change Index)"
    >
      RCI {rci < 0 ? "−" : ""}{faRci} {reliable ? "— قابل‌اعتماد" : "— نوسان عادی"}
    </span>
  );
}

/** کارته بخش با عنوان */
export function SectionCard({
  title,
  extra,
  children,
  className = "",
  id,
}: {
  title?: string;
  extra?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      {(title || extra) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h2 className="text-base font-bold text-slate-900">{title}</h2>}
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}

/** حالت خالی */
export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
      <p className="font-bold text-slate-700">{title}</p>
      {description && <p className="max-w-md text-sm leading-6 text-slate-500">{description}</p>}
      {action}
    </div>
  );
}
