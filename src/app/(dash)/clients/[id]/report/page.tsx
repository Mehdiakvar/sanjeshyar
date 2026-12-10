import { notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentTherapist } from "@/lib/session";
import { getClientSummary } from "@/lib/queries";
import { logAudit } from "@/lib/audit";
import { trendChartSvg } from "@/lib/report-svg";
import ReportToolbar from "@/components/ReportToolbar";
import { ALERT_TYPE_LABELS } from "@/lib/bands";
import { APP_NAME, DISCLAIMER_TEXT } from "@/lib/constants";
import { jDate, jDateLong, jDateShort, jDateWeekday } from "@/lib/jalali";
import { faNum } from "@/lib/fa";
import { faFloat } from "@/lib/scoring";

export const metadata = { title: "گزارش روند مراجع" };

/**
 * گزارش روند — بخشش ۷.۳ (قابل‌اشتراک با مراجع) و ۷.۴ (ارجاع/سوپرویژن با ناشناس‌سازی)
 * صفحه برای چاپ بهینه است؛ خروجی PDF از API با Chrome headless تولید می‌شود.
 */
export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ type?: string; anon?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const t = await getCurrentTherapist();
  if (!t) return null;

  const type = sp.type === "client" ? "client" : "supervision";
  const anon = type === "supervision" ? sp.anon !== "0" : sp.anon === "1";

  const s = await getClientSummary(t.id, id);
  if (!s) notFound();

  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "report_view",
    entity: "Client",
    entityId: id,
    ip: null,
    meta: { type, anon },
  });

  const displayName = anon ? `مراجع ${s.client.pseudonymCode}` : s.client.displayName;
  const now = new Date();

  const charts = s.trends.map((tr) => ({
    code: tr.code,
    titleFa: tr.titleFa,
    direction: tr.direction,
    latest: tr.latest,
    svg: trendChartSvg({
      points: tr.points.map((p) => ({ dateJ: jDateShort(new Date(p.dateISO)), raw: p.raw })),
      bands: (tr.rule?.bands ?? []).map((b) => ({ min: b.min, max: b.max, label: b.label, color: b.color })),
      direction: tr.direction,
    }),
  }));

  const plainTrendWord = (code: string) => {
    const tr = s.trends.find((x) => x.code === code);
    if (!tr?.latest || tr.latest.change === null) return "نخستین سنجش — نقطه مبنا برای پیگیری ثبت شد.";
    const improving = tr.direction === "lower_better" ? tr.latest.change < 0 : tr.latest.change > 0;
    if (tr.latest.change === 0) return "در نوبت اخیر تغییری نسبت به نوبت قبل نبوده است.";
    return improving
      ? `خبر خوب: در نوبت اخیر نسبت به نوبت قبل، ${faNum(Math.abs(tr.latest.change))} نمره بهتر شدید.`
      : `در نوبت اخیر نسبت به نوبت قبل، ${faNum(Math.abs(tr.latest.change))} نمره تغییر در جهت علائم داشتید — ارزش مرور با درمانگرتان دارد.`;
  };

  return (
    <div dir="rtl" className="min-h-dvh bg-slate-100 pb-14 print:bg-white print:pb-0">
      {/* نوار ابزار — در چاپ حذف می‌شود */}
      <ReportToolbar
        clientId={s.client.id}
        type={type}
        anon={anon}
        pseudonym={s.client.pseudonymCode}
      />

      <div className="mx-auto my-6 max-w-[820px] bg-white p-10 shadow-lg print:my-0 print:max-w-none print:p-3 print:shadow-none">
        {/* سربرگ */}
        <div className="flex items-start justify-between border-b-2 border-cyan-700 pb-4">
          <div>
            <p className="text-lg font-black text-cyan-800">{APP_NAME}</p>
            <p className="mt-1 max-w-md text-xs leading-5 text-slate-500">{DISCLAIMER_TEXT}</p>
          </div>
          <div className="text-end text-xs leading-6 text-slate-600">
            <p className="font-bold">
              {type === "client" ? "گزارش پیشرفت — ویژه مراجع" : "گزارش روند درمان — سوپرویژن/ارجاع"}
            </p>
            <p>{jDateWeekday(now)}</p>
            <p>{anon ? "نسخه ناشناس‌شده" : "نسخه با نام"}</p>
          </div>
        </div>

        {/* شناسنامه پرونده */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7">
          <p>
            <span className="font-bold">{type === "client" ? "تهیه‌شده برای: " : "مراجع: "}</span>
            {type === "client" ? s.client.displayName : displayName}
          </p>
          <p>
            <span className="font-bold">درمانگر: </span>
            {t.fullName || "—"}
            {t.specialty ? ` (${t.specialty})` : ""}
          </p>
          {type === "supervision" && (
            <p className="flex flex-wrap gap-x-4">
              <span>
                <span className="font-bold">شناسه ناشناس: </span>
                <span dir="ltr" className="font-mono">{s.client.pseudonymCode}</span>
              </span>
              {s.client.primaryDx && (
                <span>
                  <span className="font-bold">تشخیص اولیه: </span>
                  {s.client.primaryDx}
                </span>
              )}
            </p>
          )}
          <p>
            <span className="font-bold">شروع درمان: </span>
            {jDate(new Date(s.client.therapyStartISO))}
            {" — "}
            <span className="font-bold">تاریخ گزارش: </span>
            {jDate(now)}
          </p>
        </div>

        {/* نمودارها */}
        <h2 className="mt-6 text-base font-black text-slate-800">
          {type === "client" ? "روند نمرات شما در طول درمان" : "روند نمرات سنجش‌ها"}
        </h2>
        {charts.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">
            هنوز نوبت سنجش کاملی برای این مراجع ثبت نشده است.
          </p>
        ) : (
          charts.map((c) => (
            <div key={c.code} className="mt-4 rounded-xl border border-slate-200 p-3">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-800">{c.titleFa}</p>
                {c.latest && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-cyan-50 px-2 py-0.5 font-bold text-cyan-800">
                      آخرین نمره: {faNum(c.latest.raw)}
                    </span>
                    {c.latest.band && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
                        {c.latest.band.label}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="overflow-x-auto" dangerouslySetInnerHTML={{ __html: c.svg }} />
              {type === "client" ? (
                <p className="mt-1 text-xs leading-6 text-slate-600">{plainTrendWord(c.code)}</p>
              ) : (
                c.latest && (
                  <p className="mt-1 text-xs leading-6 text-slate-600">
                    تغییر نسبت به نوبت قبل:{" "}
                    {c.latest.change === null
                      ? "—"
                      : `${c.latest.change > 0 ? "+" : "−"}${faNum(Math.abs(c.latest.change))}`}
                    {" — "}
                    {c.latest.rci !== null
                      ? `RCI = ${faFloat(c.latest.rci)} (${c.latest.reliableChange ? "تغییر قابل‌اعتماد آماری" : "در حد نوسان عادی"})`
                      : "RCI: بدون پارامتر برای این مقیاس"}
                  </p>
                )
              )}
            </div>
          ))
        )}

        {/* جدول سنجش‌ها — فقط نسخه سوپرویژن */}
        {type === "supervision" && s.history.length > 0 && (
          <>
            <h2 className="mt-7 text-base font-black text-slate-800">فهرست نوبت‌های سنجش</h2>
            <table className="mt-2 w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600">
                  <th className="border border-slate-200 px-2 py-1.5 text-start">تاریخ</th>
                  <th className="border border-slate-200 px-2 py-1.5 text-start">مقیاس</th>
                  <th className="border border-slate-200 px-2 py-1.5 text-start">نمره</th>
                  <th className="border border-slate-200 px-2 py-1.5 text-start">باند شدت</th>
                  <th className="border border-slate-200 px-2 py-1.5 text-start">تغییر</th>
                  <th className="border border-slate-200 px-2 py-1.5 text-start">RCI</th>
                </tr>
              </thead>
              <tbody>
                {s.history.map((h) => (
                  <tr key={h.id} className="odd:bg-white even:bg-slate-50/60">
                    <td className="border border-slate-200 px-2 py-1.5">{jDate(new Date(h.dateISO))}</td>
                    <td className="border border-slate-200 px-2 py-1.5" dir="ltr">{h.instrumentCode}</td>
                    <td className="border border-slate-200 px-2 py-1.5 font-bold">{h.raw !== null ? faNum(h.raw) : "—"}</td>
                    <td className="border border-slate-200 px-2 py-1.5">{h.band?.label ?? "—"}</td>
                    <td className="border border-slate-200 px-2 py-1.5">
                      {h.change === null ? "—" : `${h.change > 0 ? "+" : "−"}${faNum(Math.abs(h.change))}`}
                    </td>
                    <td className="border border-slate-200 px-2 py-1.5" dir="ltr">
                      {h.rci !== null ? faFloat(h.rci) + (h.reliableChange ? "*" : "") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1 text-[10px] text-slate-400">* تغییر قابل‌اعتماد آماری (|RCI| ≥ ۱٫۹۶)</p>
          </>
        )}

        {/* هشدارها — فقط سوپرویژن */}
        {type === "supervision" && (s.openAlerts.length > 0 || s.recentAlerts.length > 0) && (
          <>
            <h2 className="mt-7 text-base font-black text-slate-800">هشدارها و رویدادهای بالینی</h2>
            <table className="mt-2 w-full border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600">
                  <th className="border border-slate-200 px-2 py-1.5 text-start">تاریخ</th>
                  <th className="border border-slate-200 px-2 py-1.5 text-start">نوع</th>
                  <th className="border border-slate-200 px-2 py-1.5 text-start">شدت / وضعیت</th>
                  <th className="border border-slate-200 px-2 py-1.5 text-start">شرح</th>
                </tr>
              </thead>
              <tbody>
                {(s.openAlerts.length > 0 ? s.openAlerts : s.recentAlerts).map((a) => (
                  <tr key={a.id} className="odd:bg-white even:bg-slate-50/60">
                    <td className="border border-slate-200 px-2 py-1.5">{jDate(new Date(a.createdAtISO))}</td>
                    <td className="border border-slate-200 px-2 py-1.5">{ALERT_TYPE_LABELS[a.type] ?? a.type}</td>
                    <td className="border border-slate-200 px-2 py-1.5">
                      {a.severity === "critical" ? "بحرانی" : "هشدار"}
                      {" / "}
                      {"status" in a
                        ? a.status === "open"
                          ? "باز"
                          : a.status === "acknowledged"
                            ? "رسیدگی‌شده"
                            : "بسته‌شده"
                        : "باز"}
                    </td>
                    <td className="border border-slate-200 px-2 py-1.5 leading-5">{a.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}

        {/* پاسخ‌های پرچم‌دار — فقط سوپرویژن */}
        {type === "supervision" && s.flaggedResponses.length > 0 && (
          <>
            <h2 className="mt-7 text-base font-black text-slate-800">پاسخ‌های پرخطر ثبت‌شده (آیتم ایمنی)</h2>
            <ul className="mt-2 space-y-1 text-xs leading-6 text-slate-700">
              {s.flaggedResponses.map((f, i) => (
                <li key={i} className="rounded-lg bg-red-50 px-3 py-1.5">
                  {jDate(new Date(f.dateISO))} — «{f.itemText}» (نمره {faNum(f.value)} از {faNum(f.maxValue)})
                </li>
              ))}
            </ul>
          </>
        )}

        {/* پیش‌نویس تفسیرها — فقط سوپرویژن */}
        {type === "supervision" && s.interpretationDrafts.length > 0 && (
          <>
            <h2 className="mt-7 text-base font-black text-slate-800">پیش‌نویس تفسیر آزمون‌های تخصصی</h2>
            {s.interpretationDrafts.map((d) => (
              <div key={d.assessmentId} className="mt-3 rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-bold text-slate-800">
                  {d.instrumentTitle} — {jDate(new Date(d.dateISO))} — نمره {faNum(d.raw)}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-6 text-slate-700">{d.draft}</p>
              </div>
            ))}
          </>
        )}

        {/* پانویس */}
        <div className="mt-8 border-t border-slate-200 pt-3 text-[11px] leading-6 text-slate-500">
          {type === "client" ? (
            <p>
              این گزارش برای مرور و گفت‌وگو با درمانگر شما تهیه شده است؛ جایگزین درمان نیست و نمره‌ها
              به‌تنهایی معیار سلامت شما نیستند. هر پرسشی درباره نمرات داشتید، در جلسه بعدی مطرح کنید.
            </p>
          ) : (
            <p>
              سنجش‌ها با ابزارهای خودگزارش‌دهی انجام شده‌اند. {DISCLAIMER_TEXT} طبق پروتکل ایمنی، هشدارهای
              بحرانی تا رسیدگی درمانگر باز می‌مانند (بخشش ۶.۴ PRD).
            </p>
          )}
          <p className="mt-1">
            تولیدشده در {jDateLong(now)} توسط {APP_NAME}.
          </p>
        </div>
      </div>

      {/* دکمه بازگشت — در چاپ حذف */}
      <div className="mx-auto max-w-[820px] px-4 print:hidden">
        <Link
          href={`/clients/${s.client.id}`}
          className="inline-block rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-600 shadow-sm hover:bg-slate-50"
        >
          بازگشت به پرونده مراجع
        </Link>
      </div>
    </div>
  );
}
