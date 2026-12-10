import { prisma } from "@/lib/db";
import { getCurrentTherapist } from "@/lib/session";
import { SectionCard } from "@/components/ui";
import { AUDIT_LABELS } from "@/lib/audit";
import { jDateTime } from "@/lib/jalali";

export const metadata = { title: "رخدادنامه" };

const ROLE_LABELS: Record<string, string> = {
  therapist: "درمانگر",
  client: "مراجع",
  system: "سیستم",
};

export default async function AuditPage() {
  const t = await getCurrentTherapist();
  if (!t) return null;

  const clients = await prisma.client.findMany({
    where: { therapistId: t.id },
    select: { pseudonymCode: true },
  });
  const pseudonyms = clients.map((c) => `client:${c.pseudonymCode}`);

  const logs = await prisma.auditLog.findMany({
    where: { OR: [{ actorId: t.id }, { actorId: { in: pseudonyms } }] },
    orderBy: { createdAt: "desc" },
    take: 150,
  });

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-black text-slate-900">رخدادنامه دسترسی‌ها (Audit)</h1>
      <p className="-mt-3 text-sm text-slate-500">
        هر دسترسی و عملیات روی داده بالینی شما و مراجعانتان در اینجا ثبت می‌شود و از لاگ عملیاتی سامانه جدا است.
      </p>

      <SectionCard>
        {logs.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-400">هنوز رخدادی ثبت نشده است.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 text-start font-medium">زمان</th>
                  <th className="py-2 text-start font-medium">عامل</th>
                  <th className="py-2 text-start font-medium">رخداد</th>
                  <th className="py-2 text-start font-medium">موجودیت</th>
                  <th className="py-2 text-start font-medium">نشانی IP</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id} className="border-b border-slate-100">
                    <td className="py-2 text-xs text-slate-500">{jDateTime(l.createdAt)}</td>
                    <td className="py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          l.actorRole === "client"
                            ? "bg-sky-50 text-sky-700"
                            : l.actorRole === "system"
                              ? "bg-slate-100 text-slate-500"
                              : "bg-cyan-50 text-cyan-700"
                        }`}
                      >
                        {ROLE_LABELS[l.actorRole] ?? l.actorRole}
                      </span>
                    </td>
                    <td className="py-2 text-xs font-bold text-slate-700">{AUDIT_LABELS[l.action] ?? l.action}</td>
                    <td className="py-2 text-xs text-slate-500">
                      {l.entity}
                      {l.entityId && l.entity !== "Caseload" ? ` (${l.entityId.slice(0, 8)}…)` : ""}
                    </td>
                    <td className="py-2 text-xs text-slate-400" dir="ltr">{l.ip ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
