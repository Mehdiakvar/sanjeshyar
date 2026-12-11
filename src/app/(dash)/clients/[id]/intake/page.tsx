import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TriangleAlert, FileText, PencilLine, Printer } from "lucide-react";
import { prisma } from "@/lib/db";
import { getCurrentTherapist } from "@/lib/session";
import { getClientSummary } from "@/lib/queries";
import { logAudit } from "@/lib/audit";
import IntakeDocument from "@/components/IntakeDocument";
import { normalizeIntake } from "@/lib/intake";
import { jDateTime } from "@/lib/jalali";

export const metadata = { title: "فرم پذیرش و ارزیابی اولیه" };

export default async function IntakeViewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const t = await getCurrentTherapist();
  if (!t) return null;

  const summary = await getClientSummary(t.id, id);
  if (!summary) notFound();

  const intake = await prisma.intake.findUnique({ where: { clientId: id } });

  // فرم پذیرشِ تکمیل‌نشده → مستقیم به حالت ویرایش (شروع پذیرش)
  if (!intake) redirect(`/clients/${id}/intake/edit`);

  // ثبت دسترسی به داده بالینی (۹.۱)
  await logAudit({ actorId: t.id, actorRole: "therapist", action: "intake_view", entity: "Intake", entityId: intake.id, meta: { clientId: id, page: "view" } });

  return (
    <div className="space-y-4">
      {/* سربرگ سند + اکشن‌ها */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black text-slate-900">
            <FileText className="h-6 w-6 text-cyan-700" />
            فرم پذیرش — سند بالینی
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            مراجع: <span className="font-bold text-slate-700">{summary.client.displayName}</span>
            {intake && <span className="ms-2 text-xs text-slate-400">— آخرین ذخیره: {jDateTime(intake.updatedAt)}</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/clients/${id}/intake/edit`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-cyan-800"
          >
            <PencilLine className="h-4 w-4" />
            ویرایش فرم
          </Link>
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

      {/* پیام موفقیت پس از ذخیره از حالت ویرایش */}
      {sp.saved === "1" && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700">
          {summary.redFlag
            ? "فرم پذیرش ذخیره شد — پرچم قرمز ریسک روی پرونده فعال است و در بالای پرونده نمایش داده می‌شود."
            : "فرم پذیرش ذخیره شد."}
        </p>
      )}

      {/* پرچم قرمز */}
      {summary.redFlag && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-red-500 bg-red-50 px-5 py-4 shadow-sm">
          <TriangleAlert className="h-7 w-7 text-red-600" />
          <p className="text-sm font-black text-red-800">
            پرچم قرمز ریسک روی این پرونده فعال است
            {summary.redFlagNote ? ` — ${summary.redFlagNote}` : ""}
            {summary.redFlagAtISO && (
              <span className="font-normal text-xs text-red-600"> (از {jDateTime(new Date(summary.redFlagAtISO))})</span>
            )}
          </p>
          <Link
            href={`/clients/${id}/intake/edit`}
            className="ms-auto rounded-xl border border-red-500 bg-white px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-100"
          >
            بازنگری ارزیابی ریسک
          </Link>
        </div>
      )}

      {/* سند بالینی (نمای نمایش — فقط‌خواندنی) */}
      <IntakeDocument data={normalizeIntake(intake.data)} redFlagActive={summary.redFlag} />

      {/* راهنمای چاپ */}
      <p className="flex items-center gap-1.5 text-xs text-slate-400">
        <Printer className="h-3.5 w-3.5" />
        برای نسخهٔ چاپی کامل روند درمان (شامل نمودارها)، از صفحهٔ «گزارش و چاپ / PDF» پرونده استفاده کنید.
      </p>
    </div>
  );
}
