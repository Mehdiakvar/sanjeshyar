import { notFound } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { getCurrentTherapist } from "@/lib/session";
import { getClientSummary, listInstruments } from "@/lib/queries";
import { logAudit } from "@/lib/audit";
import TrendChart from "@/components/TrendChart";
import SendAssessmentCard from "@/components/SendAssessmentCard";
import ClientActions from "@/components/ClientActions";
import AlertActions from "@/components/AlertActions";
import ScheduleControls from "@/components/ScheduleControls";
import { BandBadge, DeltaBadge, RciBadge, SectionCard } from "@/components/ui";
import { ALERT_SEVERITY_STYLES, ALERT_TYPE_LABELS, BAND_STYLES } from "@/lib/bands";
import { jDate, jDateTime } from "@/lib/jalali";
import { faNum } from "@/lib/fa";
import { DEFAULT_SAFETY_MESSAGE } from "@/lib/constants";

export const metadata = { title: "خلاصه پیش‌جلسه" };

const STATUS_LABELS: Record<string, string> = {
  active: "در حال درمان",
  paused: "مکث",
  discharged: "خاتمه‌یافته",
};

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getCurrentTherapist();
  if (!t) return null;

  const summary = await getClientSummary(t.id, id);
  if (!summary) notFound();

  // ثبت دسترسی به داده بالینی (۹.۱)
  await logAudit({ actorId: t.id, actorRole: "therapist", action: "client_view", entity: "Client", entityId: id, meta: { view: "page" } });

  const instrumentsAll = await listInstruments();
  const instruments = instrumentsAll.filter((i) => i.active); // گیت مجوز: فقط آزمون‌های فعال قابل ارسال
  const defaults = Array.isArray(t.defaultInstruments) ? (t.defaultInstruments as string[]).filter((c) => instruments.some((i) => i.code === c)) : ["PHQ9", "GAD7", "SRS"].filter((c) => instruments.some((i) => i.code === c));

  return (
    <div className="space-y-5">
      {/* ─── پرچم قرمز ریسک — بالای پرونده ─── */}
      {summary.redFlag && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-red-500 bg-red-50 px-5 py-4 shadow-sm">
          <TriangleAlert className="h-8 w-8 text-red-600" />
          <div>
            <p className="text-sm font-black text-red-800">پرچم قرمز ریسک — پروندهٔ پرخطر</p>
            <p className="mt-0.5 text-xs leading-6 text-red-700">
              {summary.redFlagNote ?? "ریسک بالا در ارزیابی بالینی"}
              {summary.redFlagAtISO && (
                <span className="font-normal text-red-500"> — فعال‌شده از {jDateTime(new Date(summary.redFlagAtISO))}</span>
              )}{" "}
              — وضعیت ایمنی در هر جلسه مجدد ارزیابی و در فرم پذیرش یا یادداشت جلسه به‌روزرسانی شود.
            </p>
          </div>
          <Link
            href={`/clients/${summary.client.id}/intake`}
            className="ms-auto rounded-xl border border-red-500 bg-white px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-100"
          >
            بازنگانی ارزیابی ریسک
          </Link>
        </div>
      )}

      {/* ─── سربرگ پرونده ─── */}
      <SectionCard>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900">{summary.client.displayName}</h1>
              {summary.redFlag && (
                <span className="rounded-full border border-red-300 bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">
                  پرچم قرمز
                </span>
              )}
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                {STATUS_LABELS[summary.client.status] ?? summary.client.status}
              </span>
              {summary.consent ? (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                  رضایت ثبت‌شده ({jDate(new Date(summary.consent.acceptedAtISO))})
                </span>
              ) : (
                <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-600">
                  رضایت هنوز ثبت نشده — گیت رضایت فعال است
                </span>
              )}
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
              <span>شناسه ناشناس: <span dir="ltr" className="font-mono">{summary.client.pseudonymCode}</span></span>
              {summary.client.phone && (
                <span>موبایل: <span dir="ltr" className="font-mono">{faNum(summary.client.phone)}</span></span>
              )}
              <span>شروع درمان: {jDate(new Date(summary.client.therapyStartISO))}</span>
              {summary.client.primaryDx && <span>تشخیص اولیه: {summary.client.primaryDx}</span>}
              {summary.client.tags && <span>برچسب‌ها: {summary.client.tags}</span>}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <ClientActions clientId={summary.client.id} status={summary.client.status} displayName={summary.client.displayName} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/clients/${summary.client.id}/intake`}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-bold transition hover:bg-cyan-50 ${
                summary.intake
                  ? "border-teal-600/40 text-teal-700"
                  : "border-cyan-700 text-cyan-800"
              }`}
              title={summary.intake ? `آخرین ذخیره: ${jDate(new Date(summary.intake.updatedAtISO))}` : "تکمیل نشده"}
            >
              فرم پذیرش {summary.intake ? "(تکمیل‌شده)" : "(تکمیل نشده)"}
            </Link>
            <Link
              href={`/clients/${summary.client.id}/notes`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-700 px-4 py-2 text-sm font-bold text-cyan-800 transition hover:bg-cyan-50"
            >
              یادداشت‌های جلسه ({faNum(summary.noteCount)})
            </Link>
            <Link
              href={`/clients/${summary.client.id}/report`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-700 px-4 py-2 text-sm font-bold text-cyan-800 transition hover:bg-cyan-50"
            >
              گزارش و چاپ / PDF
            </Link>
          </div>
        </div>
      </SectionCard>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* ─── ستون اصلی: نمودار روند (AC4) ─── */}
        <div className="space-y-5 lg:col-span-2">
          {summary.trends.length === 0 ? (
            <SectionCard title="روند نمرات">
              <p className="py-6 text-center text-sm text-slate-500">
                هنوز نوبت سنجش کاملی ثبت نشده است. پس از تکمیل اولین فرم توسط مراجع، روند نمرات اینجا نمایش داده
                می‌شود.
              </p>
            </SectionCard>
          ) : (
            summary.trends.map((tr) => (
              <SectionCard
                key={tr.code}
                title={tr.titleFa}
                extra={
                  tr.latest && (
                    <div className="flex items-center gap-2">
                      <span className="text-3xl font-black text-slate-900">{faNum(tr.latest.raw)}</span>
                      <div className="flex flex-col items-start gap-1">
                        <BandBadge band={tr.latest.band} />
                        <DeltaBadge change={tr.latest.change} direction={tr.direction} />
                        <RciBadge rci={tr.latest.rci} reliable={tr.latest.reliableChange} />
                      </div>
                    </div>
                  )
                }
              >
                <TrendChart
                  points={tr.points}
                  bands={(tr.rule?.bands ?? []).map((b) => ({ min: b.min, max: b.max, label: b.label, color: b.color }))}
                  yMax={Math.max(...(tr.rule?.bands ?? [{ max: tr.latest?.raw ?? 20 }]).map((b) => b.max)) + 1}
                  direction={tr.direction}
                />
                {tr.code === "PHQ9" && (
                  <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] leading-5 text-slate-500">
                    آیتم ۹ (افکار آسیب به خود) به‌صورت پرچم ایمنی رصد می‌شود؛ پاسخ مثبت به‌طور فوری هشدار بحرانی
                    می‌سازد.
                  </p>
                )}
              </SectionCard>
            ))
          )}

          {/* پیش‌نویس تفسیر آزمون‌های تخصصی (۴.۶ — فاز ۱) */}
          {summary.interpretationDrafts.length > 0 && (
            <SectionCard title="پیش‌نویس تفسیر آزمون‌های تخصصی">
              <p className="mb-3 text-xs leading-5 text-slate-500">
                این متن‌ها به‌صورت خودکار تولید شده‌اند، تشخیص نیستند و جایگزین قضاوت بالینی نیستند؛ پیش از
                گفت‌وگو با مراجع بازبینی شوند.
              </p>
              <div className="space-y-2">
                {summary.interpretationDrafts.map((d) => (
                  <details key={d.assessmentId} className="rounded-xl border border-slate-200 bg-slate-50/60">
                    <summary className="cursor-pointer px-4 py-2.5 text-sm">
                      <span className="font-bold text-slate-800">{d.instrumentTitle}</span>
                      <span className="ms-2 text-xs text-slate-500">— {jDate(new Date(d.dateISO))}</span>
                      <span className="ms-2 rounded-full bg-cyan-50 px-2 py-0.5 text-[11px] font-bold text-cyan-700">
                        نمره {faNum(d.raw)}
                      </span>
                    </summary>
                    <p className="whitespace-pre-wrap border-t border-slate-200 px-4 py-3 text-[13px] leading-7 text-slate-700">
                      {d.draft}
                    </p>
                  </details>
                ))}
              </div>
            </SectionCard>
          )}

          {/* پاسخ‌های پرچم‌دار ایمنی */}
          {summary.flaggedResponses.length > 0 && (
            <SectionCard title="پاسخ‌های قابل‌توجه (آیتم ایمنی)">
              <ul className="space-y-2">
                {summary.flaggedResponses.map((f, i) => (
                  <li key={i} className="rounded-xl border border-red-100 bg-red-50/60 px-3 py-2 text-sm">
                    <span className="font-bold text-red-700">{jDate(new Date(f.dateISO))}</span>
                    <span className="text-red-800"> — «{f.itemText}»</span>
                    <span className="text-red-600"> (نمره {faNum(f.value)} از {faNum(f.maxValue)})</span>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}

          {/* تاریخچه ارسال‌ها */}
          <SectionCard title="تاریخچه سنجش‌ها">
            {summary.history.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">هنوز فرمی ارسال نشده است.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2 text-start font-medium">تاریخ</th>
                      <th className="py-2 text-start font-medium">مقیاس</th>
                      <th className="py-2 text-start font-medium">وضعیت</th>
                      <th className="py-2 text-start font-medium">نمره</th>
                      <th className="py-2 text-start font-medium">باند</th>
                      <th className="py-2 text-start font-medium">تغییر / RCI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.history.map((h) => (
                      <tr key={h.id} className="border-b border-slate-100">
                        <td className="py-2 text-xs text-slate-500">{jDate(new Date(h.dateISO))}</td>
                        <td className="py-2"><span dir="ltr" className="font-bold text-slate-700">{h.instrumentCode}</span></td>
                        <td className="py-2 text-xs">
                          <span
                            className={`rounded-full border px-2 py-0.5 font-bold ${
                              h.status === "completed"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : h.status === "expired"
                                  ? "border-amber-200 bg-amber-50 text-amber-700"
                                  : "border-sky-200 bg-sky-50 text-sky-700"
                            }`}
                          >
                            {h.status === "completed" ? "تکمیل‌شده" : h.status === "expired" ? "منقضی/معوق" : h.status === "opened" ? "باز‌شده" : "ارسال‌شده"}
                          </span>
                        </td>
                        <td className="py-2 font-bold text-slate-800">{h.raw !== null ? faNum(h.raw) : "—"}</td>
                        <td className="py-2"><BandBadge band={h.band} /></td>
                        <td className="py-2">
                          <div className="flex flex-col items-start gap-1">
                            <DeltaBadge change={h.change} direction={h.direction} />
                            {h.raw !== null && (
                              <RciBadge rci={h.rci} reliable={h.reliableChange} />
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </div>

        {/* ─── ستون کنار: ارسال، هشدارها، انتظار، زمان‌بندی ─── */}
        <div className="space-y-5">
          <SectionCard title="ارسال بسته سنجش">
            <SendAssessmentCard
              clientId={summary.client.id}
              instruments={instruments}
              defaults={defaults}
            />
          </SectionCard>

          <SectionCard title={`هشدارهای باز (${faNum(summary.openAlerts.length)})`}>
            {summary.openAlerts.length === 0 ? (
              <p className="py-2 text-sm text-slate-500">هشدار بازی وجود ندارد.</p>
            ) : (
              <ul className="space-y-3">
                {summary.openAlerts.map((a) => (
                  <li
                    key={a.id}
                    className={`rounded-xl border p-3 text-sm ${
                      a.severity === "critical" ? "border-red-200 bg-red-50" : "border-amber-200 bg-amber-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${ALERT_SEVERITY_STYLES[a.severity]?.chip}`}>
                        {ALERT_SEVERITY_STYLES[a.severity]?.label ?? a.severity}
                      </span>
                      <span className="text-xs font-bold text-slate-600">{ALERT_TYPE_LABELS[a.type] ?? a.type}</span>
                      <span className="ms-auto text-[11px] text-slate-400">{jDate(new Date(a.createdAtISO))}</span>
                    </div>
                    <p className={`mt-2 leading-6 ${a.severity === "critical" ? "text-red-800" : "text-amber-800"}`}>
                      {a.message}
                    </p>
                    {a.severity === "critical" && (
                      <p className="mt-2 text-[11px] leading-5 text-red-500">
                        طبق پروتکل ایمنی، این هشدار تا رسیدگی درمانگر باز می‌ماند.
                      </p>
                    )}
                    <div className="mt-2">
                      <AlertActions alertId={a.id} status="open" />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="فرم‌های در انتظار مراجع">
            {summary.pendingForms.length === 0 ? (
              <p className="py-2 text-sm text-slate-500">فرم فعالی در انتظار نیست.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {summary.pendingForms.map((f) => (
                  <li key={f.id} className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                    <p className="font-bold text-slate-700">{f.instrumentTitle}</p>
                    <p className="text-xs text-slate-500">
                      ارسال: {jDateTime(new Date(f.sentAtISO))} — اعتبار تا {jDateTime(new Date(f.expiresAtISO))}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="زمان‌بندی دوره‌ای">
            <ScheduleControls
              clientId={summary.client.id}
              instruments={instruments.map((i) => ({ code: i.code, titleFa: i.titleFa }))}
              current={summary.schedules}
            />
          </SectionCard>

          <SectionCard title="یادداشت ایمنی درمانگر">
            <p className="text-[11px] leading-5 text-slate-500">
              پیام حمایتی که هنگام پاسخ پرخطر مراجع به او نمایش داده می‌شود، از بخش تنظیمات قابل ویرایش است و باید
              توسط مشاور بالینی تأیید شود. متن پیش‌فرض سامانه:
            </p>
            <p className="mt-2 max-h-32 overflow-y-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs leading-6 text-slate-600">
              {(t.safetyMessage || DEFAULT_SAFETY_MESSAGE).slice(0, 300)}
            </p>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
