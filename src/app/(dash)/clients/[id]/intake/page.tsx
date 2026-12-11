import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentTherapist } from "@/lib/session";
import { getClientSummary } from "@/lib/queries";
import { logAudit } from "@/lib/audit";
import IntakeForm from "@/components/IntakeForm";
import { normalizeIntake, type IntakeData } from "@/lib/intake";
import { jDateTime } from "@/lib/jalali";

export const metadata = { title: "فرم پذیرش و ارزیابی اولیه" };

export default async function IntakePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getCurrentTherapist();
  if (!t) return null;

  const summary = await getClientSummary(t.id, id);
  if (!summary) notFound();

  const intake = await prisma.intake.findUnique({ where: { clientId: id } });
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "intake_view",
    entity: "Intake",
    entityId: intake?.id ?? null,
    meta: { clientId: id, page: true },
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900">فرم پذیرش و ارزیابی اولیه</h1>
          <p className="mt-1 text-sm text-slate-500">
            مراجع: <span className="font-bold text-slate-700">{summary.client.displayName}</span> — ساختار استاندارد
            بالینی: CC، شرح حال HPI، ارزیابی ریسک (C-SSRS)، معاینهٔ وضعیت روانی MSE، تاریخچه‌ها، مواد و تشخیص DSM-5-TR/ICD-11
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/clients/${id}`}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
          >
            بازگشت به پرونده
          </Link>
          <Link
            href={`/clients/${id}/notes`}
            className="rounded-xl border border-cyan-700 px-4 py-2 text-sm font-bold text-cyan-800 transition hover:bg-cyan-50"
          >
            یادداشت‌های جلسه
          </Link>
        </div>
      </div>

      {summary.redFlag && (
        <div className="rounded-2xl border-2 border-red-400 bg-red-50 px-4 py-3 text-sm font-bold text-red-800">
          پرچم قرمز ریسک روی این پرونده فعال است
          {summary.redFlagNote ? ` — ${summary.redFlagNote}` : ""}
          {summary.redFlagAtISO && (
            <span className="font-normal text-xs text-red-600"> (از {jDateTime(new Date(summary.redFlagAtISO))})</span>
          )}
        </div>
      )}

      {intake && (
        <p className="text-xs text-slate-400">
          آخرین ذخیرهٔ فرم: {jDateTime(intake.updatedAt)}
        </p>
      )}

      <IntakeForm
        clientId={id}
        clientName={summary.client.displayName}
        initialData={intake ? (normalizeIntake(intake.data) as IntakeData) : null}
        initialRedFlag={{ active: summary.redFlag, note: summary.redFlagNote }}
        updatedAtISO={intake ? intake.updatedAt.toISOString() : null}
      />
    </div>
  );
}
