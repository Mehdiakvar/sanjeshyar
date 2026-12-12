"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { jDate } from "@/lib/jalali";
import { faNum } from "@/lib/fa";
import { BandBadge, DeltaBadge, EmptyState, StatusChip } from "@/components/ui";
import type { CaseloadRow } from "@/lib/queries";

const FILTERS = [
  { key: "all", label: "همه" },
  { key: "attention", label: "نیازمند توجه" },
  { key: "improving", label: "در حال بهبود" },
  { key: "deteriorating", label: "بدتر شدن" },
  { key: "overdue", label: "فرم معوق" },
  { key: "discharge_ready", label: "آماده ختم" },
] as const;

const SCORE_COLS = [
  { code: "PHQ9", label: "PHQ-9", direction: "lower_better" },
  { code: "GAD7", label: "GAD-7", direction: "lower_better" },
  { code: "SRS", label: "SRS", direction: "higher_better" },
];

function matchesFilter(r: CaseloadRow, f: string) {
  if (f === "all") return true;
  if (f === "attention")
    return ["safety", "deteriorating", "dropout_risk", "overdue"].includes(r.trendStatus);
  if (f === "improving") return r.trendStatus === "improving" || r.trendStatus === "discharge_ready";
  if (f === "deteriorating") return r.trendStatus === "deteriorating" || r.trendStatus === "safety";
  return r.trendStatus === f;
}

export default function CaseloadTable({
  rows,
  initialFilter = "all",
}: {
  rows: CaseloadRow[];
  /** فیلتر اولیه از URL (?filter=…) — پیوند از کاشی‌های آماری (توصیهٔ مرحله ۱: A-1) */
  initialFilter?: string;
}) {
  const [filter, setFilter] = useState<string>(FILTERS.some((f) => f.key === initialFilter) ? initialFilter : "all");
  const [q, setQ] = useState("");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows.length };
    for (const f of FILTERS) {
      if (f.key === "all") continue;
      c[f.key] = rows.filter((r) => matchesFilter(r, f.key)).length;
    }
    return c;
  }, [rows]);

  const visible = useMemo(() => {
    const term = q.trim();
    return rows.filter(
      (r) =>
        matchesFilter(r, filter) &&
        (term === "" ||
          r.displayName.includes(term) ||
          r.pseudonymCode.includes(term.toUpperCase()) ||
          r.tags.includes(term))
    );
  }, [rows, filter, q]);

  if (rows.length === 0) {
    return (
      <EmptyState
        title="هنوز مراجعی ثبت نشده است"
        description="برای شروع حلقه سنجش، اولین مراجع را اضافه کنید و بسته سنجش را برایش ارسال کنید."
        action={
          <Link
            href="/clients/new"
            className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-cyan-800"
          >
            افزودن اولین مراجع
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      {/* جستجو — بالای فیلترها، اولین چیزی که به دنبالش می‌گردیم */}
      <div className="flex items-center gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="جستجوی نام، شناسه یا برچسب…"
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100 sm:max-w-72"
        />
        <span className="shrink-0 text-xs text-slate-400">
          {faNum(visible.length)} از {faNum(rows.length)}
        </span>
      </div>

      {/* فیلترها — با شمارندهٔ مراجعان در هر وضعیت */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map((f) => {
          const n = counts[f.key] ?? 0;
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              aria-pressed={active}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? "border-cyan-300 bg-cyan-50 text-cyan-800"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {f.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                  active ? "bg-cyan-100 text-cyan-700" : "bg-slate-100 text-slate-500"
                }`}
              >
                {faNum(n)}
              </span>
            </button>
          );
        })}
      </div>

      {/* نمای موبایل: کارت‌های عمودی — بدون اسکرول افقی */}
      <div className="space-y-2 md:hidden">
        {visible.map((r) => (
          <Link
            key={r.id}
            href={`/clients/${r.id}`}
            className="block rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition active:bg-cyan-50/60"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-bold text-slate-800">{r.displayName}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                  <span dir="ltr">{r.pseudonymCode}</span>
                  {r.redFlag && (
                    <span className="rounded-full border border-red-300 bg-red-100 px-1.5 py-0.5 font-bold text-red-700">
                      پرچم قرمز ریسک
                    </span>
                  )}
                  {!r.consentGiven && (
                    <span className="rounded-full border border-red-200 bg-red-50 px-1.5 py-0.5 font-bold text-red-600">
                      بدون رضایت
                    </span>
                  )}
                </div>
              </div>
              <StatusChip statusKey={r.trendStatus} />
            </div>
            <div className="mt-2.5 flex items-center gap-3 border-t border-slate-100 pt-2.5">
              {SCORE_COLS.map((c) => {
                const s = r.latest[c.code] ?? null;
                return (
                  <span key={c.code} className="flex flex-col">
                    <span dir="ltr" className="text-[10px] font-bold text-slate-400">{c.label}</span>
                    {s ? (
                      <span className="flex items-center gap-1">
                        <span className="text-sm font-black text-slate-800">{faNum(s.raw)}</span>
                        <DeltaBadge change={s.change} direction={c.direction} />
                      </span>
                    ) : (
                      <span className="text-xs text-slate-300">—</span>
                    )}
                  </span>
                );
              })}
              <span className="ms-auto flex flex-col items-end">
                {r.pendingCount > 0 ? (
                  <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700">
                    {faNum(r.pendingCount)} فرم فعال
                  </span>
                ) : r.overdueCount > 0 ? (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                    {faNum(r.overdueCount)} معوق
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    آخرین سنجش: {r.lastMeasurementISO ? jDate(new Date(r.lastMeasurementISO)) : "—"}
                  </span>
                )}
              </span>
            </div>
          </Link>
        ))}
        {visible.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-400">
            موردی با این فیلتر یافت نشد.
          </p>
        )}
      </div>

      {/* نمای دسکتاپ: جدول */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
              <th className="px-4 py-3 text-start font-medium">مراجع</th>
              <th className="px-3 py-3 text-start font-medium">وضعیت</th>
              {SCORE_COLS.map((c) => (
                <th key={c.code} className="px-3 py-3 text-start font-medium">
                  {c.label}
                </th>
              ))}
              <th className="px-3 py-3 text-start font-medium">آخرین سنجش</th>
              <th className="px-4 py-3 text-start font-medium">فرم در انتظار</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.id} className="border-b border-slate-100 transition hover:bg-cyan-50/40">
                <td className="px-4 py-3">
                  <Link href={`/clients/${r.id}`} className="font-bold text-slate-800 hover:text-cyan-700">
                    {r.displayName}
                  </Link>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                    <span dir="ltr">{r.pseudonymCode}</span>
                    {r.redFlag && (
                      <span className="rounded-full border border-red-300 bg-red-100 px-1.5 py-0.5 font-bold text-red-700">
                        پرچم قرمز ریسک
                      </span>
                    )}
                    {!r.consentGiven && (
                      <span className="rounded-full border border-red-200 bg-red-50 px-1.5 py-0.5 font-bold text-red-600">
                        بدون رضایت
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3">
                  <StatusChip statusKey={r.trendStatus} />
                </td>
                {SCORE_COLS.map((c) => {
                  const s = r.latest[c.code] ?? null;
                  return (
                    <td key={c.code} className="px-3 py-3">
                      {s ? (
                        <div className="flex flex-col items-start gap-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-base font-black text-slate-800">{faNum(s.raw)}</span>
                            <DeltaBadge change={s.change} direction={c.direction} />
                          </div>
                          <BandBadge band={s.band} />
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  );
                })}
                <td className="px-3 py-3 text-xs text-slate-500">
                  {r.lastMeasurementISO ? jDate(new Date(r.lastMeasurementISO)) : "—"}
                </td>
                <td className="px-4 py-3">
                  {r.pendingCount > 0 ? (
                    <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700">
                      {faNum(r.pendingCount)} فرم فعال
                    </span>
                  ) : r.overdueCount > 0 ? (
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                      {faNum(r.overdueCount)} معوق
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">—</span>
                  )}
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-sm text-slate-400">
                  موردی با این فیلتر یافت نشد.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400">
        برای دیدن خلاصهٔ پیش‌جلسه، روی نام مراجع کلیک کنید.
      </p>
    </div>
  );
}
