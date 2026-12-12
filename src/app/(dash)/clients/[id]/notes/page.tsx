import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentTherapist } from "@/lib/session";
import { getClientSummary } from "@/lib/queries";
import { logAudit } from "@/lib/audit";
import NotesPanel from "@/components/NotesPanel";
import { BandBadge } from "@/components/ui";
import { jDateTime, jDate } from "@/lib/jalali";
import { faNum } from "@/lib/fa";

export const metadata = { title: "یادداشت‌های جلسه" };

export default async function NotesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getCurrentTherapist();
  if (!t) return null;

  const summary = await getClientSummary(t.id, id);
  if (!summary) notFound();

  const notes = await prisma.progressNote.findMany({
    where: { clientId: id },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "note_view",
    entity: "ProgressNote",
    entityId: null,
    meta: { clientId: id, page: true, count: notes.length },
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900">یادداشت‌های جلسه</h1>
          <p className="mt-1 text-sm text-slate-500">
            مراجع: <span className="font-bold text-slate-700">{summary.client.displayName}</span> — یادداشت‌ها قالب‌محور
            هستند (SOAP / DAP / CBT / طرحواره‌درمانی / روان‌تحلیلی / ACT) و پس از امضا قفل می‌شوند.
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
            href={`/clients/${id}/intake`}
            className="rounded-xl border border-cyan-700 px-4 py-2 text-sm font-bold text-cyan-800 transition hover:bg-cyan-50"
          >
            فرم پذیرش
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

      {/* آخرین سنجش‌ها در دسترس حین نگارش — بدون نیاز به حافظهٔ درمانگر (توصیهٔ مرحله ۱: C-1) */}
      {summary.trends.filter((tr) => tr.latest).length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-xs font-bold text-slate-500">آخرین سنجش‌های مراجع — برای درج در بخش «مشاهدهٔ عینی» یادداشت</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {summary.trends
              .filter((tr) => tr.latest)
              .map((tr) => (
                <span
                  key={tr.code}
                  className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs"
                >
                  <span dir="ltr" className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                    {tr.code}
                  </span>
                  <span className="font-black text-slate-800">{faNum(tr.latest!.raw)}</span>
                  <BandBadge band={tr.latest!.band} />
                  <span className="text-[10px] text-slate-400">{jDate(new Date(tr.latest!.dateISO))}</span>
                </span>
              ))}
          </div>
        </div>
      )}

      <NotesPanel
        clientId={id}
        suggestedSessionNo={
          notes.reduce((m, n) => Math.max(m, n.sessionNo ?? 0), 0) + 1
        }
        initialNotes={notes.map((n) => ({
          id: n.id,
          format: n.format,
          sessionNo: n.sessionNo,
          summary: n.summary,
          riskFlag: n.riskFlag,
          signed: Boolean(n.signedAt),
          signedAtISO: n.signedAt?.toISOString() ?? null,
          createdAtISO: n.createdAt.toISOString(),
          updatedAtISO: n.updatedAt.toISOString(),
        }))}
      />
    </div>
  );
}
