import Link from "next/link";
import { getCurrentTherapist } from "@/lib/session";
import { getCaseload } from "@/lib/queries";
import CaseloadTable from "@/components/CaseloadTable";
import { SectionCard, StatusChip } from "@/components/ui";
import { CASELOAD_STATUS } from "@/lib/bands";
import { faNum } from "@/lib/fa";
import { UserPlus } from "lucide-react";

export const metadata = { title: "مراجعان" };

export default async function CaseloadPage() {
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
      {/* آمار کلی */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs text-slate-500">مراجعان فعال</p>
          <p className="mt-1 text-2xl font-black text-slate-900">{faNum(counts.total)}</p>
        </div>
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 shadow-sm">
          <p className="text-xs text-red-600">هشدار ایمنی باز</p>
          <p className="mt-1 text-2xl font-black text-red-700">{faNum(counts.safety)}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
          <p className="text-xs text-amber-600">نیازمند توجه</p>
          <p className="mt-1 text-2xl font-black text-amber-700">{faNum(counts.attention)}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 shadow-sm">
          <p className="text-xs text-emerald-600">در حال بهبود</p>
          <p className="mt-1 text-2xl font-black text-emerald-700">{faNum(counts.improving)}</p>
        </div>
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
        <CaseloadTable rows={rows} />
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
