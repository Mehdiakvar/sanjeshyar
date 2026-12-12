import Link from "next/link";
import { getCurrentTherapist } from "@/lib/session";
import { getCaseload } from "@/lib/queries";
import CaseloadTable from "@/components/CaseloadTable";
import { SectionCard, StatusChip } from "@/components/ui";
import { CASELOAD_STATUS } from "@/lib/bands";
import { faNum } from "@/lib/fa";
import { UserPlus } from "lucide-react";

export const metadata = { title: "مراجعان" };

/** فیلترهای معتبر — همان کلیدهای جدول (توصیهٔ مرحله ۱: A-1) */
const VALID_FILTERS = new Set(["all", "attention", "improving", "deteriorating", "overdue", "discharge_ready"]);

export default async function CaseloadPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const sp = await searchParams;
  const initialFilter = sp.filter && VALID_FILTERS.has(sp.filter) ? sp.filter : "all";
  const t = await getCurrentTherapist();
  if (!t) return null;
  const rows = await getCaseload(t.id);

  const counts = {
    safety: rows.filter((r) => r.trendStatus === "safety").length,
    attention: rows.filter(
      (r) => r.trendStatus === "safety" || r.trendStatus === "deteriorating" || r.trendStatus === "dropout_risk" || r.trendStatus === "overdue"
    ).length,
    improving: rows.filter((r) => r.trendStatus === "improving" || r.trendStatus === "discharge_ready").length,
    total: rows.length,
  };

  return (
    <div className="space-y-5">
      {/* آمار کلی — همهٔ کاشی‌ها فیلترِ همان صفحه را فعال می‌کنند (توصیهٔ مرحله ۱: A-1) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          href="/caseload?filter=all"
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-cyan-300"
        >
          <p className="text-xs text-slate-500">مراجعان فعال</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{faNum(counts.total)}</p>
        </Link>
        <Link
          href="/alerts"
          className={`rounded-2xl border p-4 shadow-sm transition hover:shadow ${
            counts.safety > 0 ? "border-red-200 bg-red-50 hover:border-red-300" : "border-red-100 bg-white"
          }`}
        >
          <p className="text-xs text-red-600">هشدار ایمنی باز</p>
          <p className={`mt-1 text-2xl font-black ${counts.safety > 0 ? "text-red-700" : "text-slate-300"}`}>
            {faNum(counts.safety)}
          </p>
        </Link>
        <Link
          href="/caseload?filter=attention"
          className={`rounded-2xl border p-4 shadow-sm transition hover:shadow ${
            counts.attention > 0 ? "border-amber-200 bg-amber-50 hover:border-amber-300" : "border-amber-100 bg-white"
          }`}
        >
          <p className="text-xs text-amber-600">نیازمند توجه</p>
          <p className={`mt-1 text-2xl font-black ${counts.attention > 0 ? "text-amber-700" : "text-slate-300"}`}>
            {faNum(counts.attention)}
          </p>
        </Link>
        <Link
          href="/caseload?filter=improving"
          className={`rounded-2xl border p-4 shadow-sm transition hover:shadow ${
            counts.improving > 0 ? "border-emerald-200 bg-emerald-50 hover:border-emerald-300" : "border-emerald-100 bg-white"
          }`}
        >
          <p className="text-xs text-emerald-600">در حال بهبود</p>
          <p className={`mt-1 text-2xl font-black ${counts.improving > 0 ? "text-emerald-700" : "text-slate-300"}`}>
            {faNum(counts.improving)}
          </p>
        </Link>
      </div>

      <SectionCard
        title="نمای کل مراجعان"
        extra={
          <Link
            href="/clients/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 px-3 py-2 text-sm font-bold text-white transition hover:bg-cyan-800"
          >
            <UserPlus size={16} />
            افزودن مراجع
          </Link>
        }
      >
        <CaseloadTable rows={rows} initialFilter={initialFilter} />
      </SectionCard>

      <p className="text-center text-xs leading-6 text-slate-400">
        راهنمای وضعیت:{" "}
        {(["safety", "deteriorating", "dropout_risk", "overdue", "improving", "discharge_ready", "stable"] as const).map(
          (k, i) => (
            <span key={k} className="mx-1 inline-block whitespace-nowrap">
              <StatusChip statusKey={k} />
            </span>
          )
        )}
      </p>
    </div>
  );
}
