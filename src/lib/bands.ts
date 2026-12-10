import type { BandColor } from "./scoring";

/** استایل‌های باند شدت — نقشه رنگ معنایی به کلاس‌های UI */
export const BAND_STYLES: Record<BandColor, { chip: string; hex: string; fill: string }> = {
  emerald: { chip: "bg-emerald-50 text-emerald-700 border-emerald-200", hex: "#10b981", fill: "#ecfdf5" },
  sky: { chip: "bg-sky-50 text-sky-700 border-sky-200", hex: "#0ea5e9", fill: "#f0f9ff" },
  amber: { chip: "bg-amber-50 text-amber-700 border-amber-200", hex: "#f59e0b", fill: "#fffbeb" },
  orange: { chip: "bg-orange-50 text-orange-700 border-orange-200", hex: "#f97316", fill: "#fff7ed" },
  red: { chip: "bg-red-50 text-red-700 border-red-200", hex: "#ef4444", fill: "#fef2f2" },
  rose: { chip: "bg-rose-50 text-rose-700 border-rose-200", hex: "#f43f5e", fill: "#fff1f2" },
  slate: { chip: "bg-slate-100 text-slate-600 border-slate-200", hex: "#64748b", fill: "#f8fafc" },
};

/** وضعیت مراجع در نمای کل مراجعان (۴.۷) */
export type CaseloadStatusKey =
  | "safety"
  | "deteriorating"
  | "dropout_risk"
  | "improving"
  | "stable"
  | "discharge_ready"
  | "overdue"
  | "no_data";

export const CASELOAD_STATUS: Record<
  CaseloadStatusKey,
  { label: string; chip: string; dot: string }
> = {
  safety: { label: "هشدار ایمنی باز", chip: "bg-red-50 text-red-700 border-red-200", dot: "#dc2626" },
  deteriorating: { label: "در حال بدتر شدن", chip: "bg-orange-50 text-orange-700 border-orange-200", dot: "#ea580c" },
  dropout_risk: { label: "ریسک ترک درمان", chip: "bg-rose-50 text-rose-700 border-rose-200", dot: "#e11d48" },
  improving: { label: "در حال بهبود", chip: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "#059669" },
  stable: { label: "بدون تغییر", chip: "bg-slate-100 text-slate-600 border-slate-200", dot: "#64748b" },
  discharge_ready: { label: "آماده ختم درمان", chip: "bg-sky-50 text-sky-700 border-sky-200", dot: "#0284c7" },
  overdue: { label: "فرم معوق", chip: "bg-amber-50 text-amber-700 border-amber-200", dot: "#d97706" },
  no_data: { label: "بدون داده سنجش", chip: "bg-slate-100 text-slate-500 border-slate-200", dot: "#94a3b8" },
};

export const ALERT_TYPE_LABELS: Record<string, string> = {
  deterioration: "بدتر شدن علائم",
  no_progress: "نبود پیشرفت",
  dropout_risk: "ریسک ترک درمان",
  safety: "هشدار ایمنی",
};

export const ALERT_SEVERITY_STYLES: Record<string, { chip: string; label: string }> = {
  critical: { chip: "bg-red-50 text-red-700 border-red-200", label: "بحرانی" },
  warning: { chip: "bg-amber-50 text-amber-700 border-amber-200", label: "هشدار" },
  info: { chip: "bg-sky-50 text-sky-700 border-sky-200", label: "اطلاع" },
};

export const ALERT_STATUS_LABELS: Record<string, string> = {
  open: "باز",
  acknowledged: "رسیدگی‌شده",
  resolved: "بسته‌شده",
};
