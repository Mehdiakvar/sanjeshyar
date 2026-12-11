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

export default function CaseloadTable({ rows }: { rows: CaseloadRow[] }) {
  const [filter, setFilter] = useState<string>("all");
  const [q, setQ] = useState("");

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
      {/* فیلتر و جستجو */}
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
              filter === f.key
                ? "border-cyan-700 bg-cyan-700 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="جستجوی نام یا شناسه…"
          className="ms-auto w-full max-w-56 rounded-xl border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-cyan-600"
        />
      </div>

      {/* جدول */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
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
        {faNum(visible.length)} از {faNum(rows.length)} مراجع نمایش داده می‌شود. برای دیدن خلاصه پیش‌جلسه، روی نام
        مراجع کلیک کنید.
      </p>
    </div>
  );
}
