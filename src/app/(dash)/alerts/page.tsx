import { prisma } from "@/lib/db";
import { getCurrentTherapist } from "@/lib/session";
import AlertActions from "@/components/AlertActions";
import { SectionCard } from "@/components/ui";
import { ALERT_SEVERITY_STYLES, ALERT_TYPE_LABELS } from "@/lib/bands";
import { jDateTime } from "@/lib/jalali";
import { TrendingUp, ShieldAlert, HeartCrack, Hourglass } from "lucide-react";

export const metadata = { title: "هشدارها" };

const STATUS_LABELS: Record<string, string> = {
  open: "باز",
  acknowledged: "رسیدگی‌شده",
  resolved: "بسته‌شده",
};

export default async function AlertsPage() {
  const t = await getCurrentTherapist();
  if (!t) return null;

  const alerts = await prisma.alert.findMany({
    where: { client: { therapistId: t.id } },
    include: { client: { select: { id: true, displayName: true, pseudonymCode: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const rank: Record<string, number> = { critical: 0, warning: 1, info: 2 };
  const groups = {
    open: alerts.filter((a) => a.status === "open").sort((x, y) => (rank[x.severity] ?? 3) - (rank[y.severity] ?? 3)),
    acknowledged: alerts.filter((a) => a.status === "acknowledged"),
    resolved: alerts.filter((a) => a.status === "resolved"),
  };

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-black text-slate-900">هشدارهای بالینی</h1>
      <p className="-mt-3 text-sm text-slate-500">
        هشدار بحرانی (ایمنی) تا رسیدگی‌شدن شما باز می‌ماند و در رخدادنامه ثبت می‌شود.
      </p>

      {(["open", "acknowledged", "resolved"] as const).map((g) => (
        <SectionCard key={g} title={`${STATUS_LABELS[g]} (${groups[g].length})`}>
          {groups[g].length === 0 ? (
            <p className="py-3 text-sm text-slate-400">موردی نیست.</p>
          ) : (
            <ul className="space-y-3">
              {groups[g].map((a) => {
                const metaInst = (a.meta as { instrument?: string } | null)?.instrument ?? null;
                const Icon =
                  a.type === "safety"
                    ? ShieldAlert
                    : a.type === "dropout_risk"
                      ? HeartCrack
                      : a.type === "deterioration"
                        ? TrendingUp
                        : Hourglass;
                const iconCls =
                  a.severity === "critical"
                    ? "bg-red-100 text-red-600"
                    : a.type === "dropout_risk"
                      ? "bg-violet-100 text-violet-600"
                      : a.type === "deterioration"
                        ? "bg-orange-100 text-orange-600"
                        : "bg-amber-100 text-amber-600";
                return (
                <li
                  key={a.id}
                  className={`flex gap-3 rounded-xl border p-3 text-sm ${
                    a.severity === "critical"
                      ? "border-red-200 bg-red-50"
                      : a.severity === "warning"
                        ? "border-amber-200 bg-amber-50"
                        : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconCls}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${ALERT_SEVERITY_STYLES[a.severity]?.chip}`}>
                      {ALERT_SEVERITY_STYLES[a.severity]?.label ?? a.severity}
                    </span>
                    <span className="text-xs font-bold text-slate-600">{ALERT_TYPE_LABELS[a.type] ?? a.type}</span>
                    <a href={`/clients/${a.client.id}`} className="font-bold text-cyan-700 hover:underline">
                      {a.client.displayName}
                    </a>
                    <span dir="ltr" className="text-[11px] text-slate-400">{a.client.pseudonymCode}</span>
                    <span className="ms-auto text-[11px] text-slate-400">{jDateTime(a.createdAt)}</span>
                  </div>
                  <p className="mt-1.5 leading-6 text-slate-700">{a.message}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <AlertActions
                      alertId={a.id}
                      status={a.status}
                      showHint
                      trendHref={metaInst ? `/clients/${a.client.id}#trend-${metaInst}` : undefined}
                    />
                    {a.acknowledgedAt && (
                      <span className="text-[11px] text-slate-400">رسیدگی: {jDateTime(a.acknowledgedAt)}</span>
                    )}
                  </div>
                  </div>
                </li>
                );
              })}
            </ul>
          )}
        </SectionCard>
      ))}
    </div>
  );
}
