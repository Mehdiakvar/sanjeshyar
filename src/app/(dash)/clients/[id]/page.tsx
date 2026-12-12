import Link from "next/link";
import { notFound } from "next/navigation";
import {
  TriangleAlert,
  ClipboardList,
  NotebookPen,
  FileDown,
  ChevronLeft,
  ShieldAlert,
  HeartCrack,
  Hourglass,
  TrendingUp,
  Activity,
} from "lucide-react";
import { getCurrentTherapist } from "@/lib/session";
import { getClientSummary, listInstruments } from "@/lib/queries";
import { logAudit } from "@/lib/audit";
import TrendChart from "@/components/TrendChart";
import SendAssessmentCard from "@/components/SendAssessmentCard";
import QuickSend from "@/components/QuickSend";
import ClientActions from "@/components/ClientActions";
import AlertActions from "@/components/AlertActions";
import ScheduleControls from "@/components/ScheduleControls";
import { BandBadge, DeltaBadge, EmptyState, RciBadge, SectionCard } from "@/components/ui";
import { ALERT_SEVERITY_STYLES, ALERT_TYPE_LABELS, BAND_STYLES } from "@/lib/bands";
import { jDate, jDateTime } from "@/lib/jalali";
import { faNum } from "@/lib/fa";
import { DEFAULT_SAFETY_MESSAGE } from "@/lib/constants";

export const metadata = { title: "پروندهٔ مراجع" };

const STATUS_LABELS: Record<string, string> = {
  active: "در حال درمان",
  paused: "مکث",
  discharged: "خاتمه‌یافته",
};

type TabKey = "summary" | "history" | "send";

const TABS: { key: TabKey; label: string }[] = [
  { key: "summary", label: "خلاصهٔ جلسه" },
  { key: "history", label: "تاریخچه و تفسیر" },
  { key: "send", label: "ارسال و زمان‌بندی" },
];

export default async function ClientPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const tab: TabKey = sp.tab === "history" || sp.tab === "send" ? sp.tab : "summary";
  const t = await getCurrentTherapist();
  if (!t) return null;

  const summary = await getClientSummary(t.id, id);
  if (!summary) notFound();

  // ثبت دسترسی به داده بالینی (۹.۱)
  await logAudit({ actorId: t.id, actorRole: "therapist", action: "client_view", entity: "Client", entityId: id, meta: { view: "page", tab } });

  const instrumentsAll = await listInstruments();
  const instruments = instrumentsAll.filter((i) => i.active); // گیت مجوز: فقط آزمون‌های فعال قابل ارسال
  const defaults = Array.isArray(t.defaultInstruments) ? (t.defaultInstruments as string[]).filter((c) => instruments.some((i) => i.code === c)) : ["PHQ9", "GAD7", "SRS"].filter((c) => instruments.some((i) => i.code === c));

  const hasCritical = summary.openAlerts.some((a) => a.severity === "critical");
  const initial = Array.from(summary.client.displayName.trim())[0] ?? "؟";

  // ─── سنتز بالینی «تصویر امروز» — هم‌ارزی هشدارهای باز (توصیهٔ مرحله ۱: B-3) ───
  const openTypes = new Set(summary.openAlerts.map((a) => a.type));
  const hasSafety = openTypes.has("safety");
  const hasAllianceIssue = openTypes.has("dropout_risk");
  const hasDeterioration = openTypes.has("deterioration");
  const hasStagnation = openTypes.has("no_progress");
  const themeCount = [hasSafety, hasAllianceIssue, hasDeterioration, hasStagnation].filter(Boolean).length;
  const showSynthesis = themeCount >= 2;
  const ruptureWithSymptoms = hasAllianceIssue && (hasDeterioration || hasStagnation);

  const trendCodeSet = new Set(summary.trends.map((tr) => tr.code));

  const tabHref = (k: TabKey) => `/clients/${id}${k === "summary" ? "" : `?tab=${k}`}`;

  return (
    <div className="space-y-4">
      {/* ─── پرچم قرمز ریسک — بالای پرونده ─── */}
      {summary.redFlag && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-red-500 bg-red-50 px-5 py-4 shadow-sm">
          <TriangleAlert className="h-8 w-8 shrink-0 text-red-600" />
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
            href={`/clients/${summary.client.id}/intake/edit`}
            className="ms-auto rounded-xl border border-red-500 bg-white px-4 py-2 text-sm font-bold text-red-700 transition hover:bg-red-100"
          >
            بازنگری ارزیابی ریسک
          </Link>
        </div>
      )}

      {/* ─── یادآور پذیرش ناقص — ایمنی (توصیهٔ مرحله ۱: B-6) ─── */}
      {!summary.intake && (
        <div
          className={`flex flex-wrap items-center gap-3 rounded-2xl border-2 px-5 py-3.5 ${
            summary.redFlag ? "border-red-400 bg-red-50" : "border-amber-300 bg-amber-50"
          }`}
        >
          <ClipboardList className={`h-6 w-6 shrink-0 ${summary.redFlag ? "text-red-600" : "text-amber-600"}`} />
          <p className={`text-sm font-bold ${summary.redFlag ? "text-red-800" : "text-amber-800"}`}>
            فرم پذیرش (CC، ارزیابی ریسک C-SSRS، MSE و…) تکمیل نشده است
            {summary.redFlag && " — روی پروندهٔ پرخطر، تکمیل ارزیابی ریسک اولویت دارد"}
          </p>
          <Link
            href={`/clients/${summary.client.id}/intake/edit`}
            className={`ms-auto rounded-xl px-4 py-2 text-sm font-bold text-white transition ${
              summary.redFlag ? "bg-red-600 hover:bg-red-700" : "bg-amber-500 hover:bg-amber-600"
            }`}
          >
            تکمیل فرم پذیرش
          </Link>
        </div>
      )}

      {/* ─── نوار «تصویر بالینی امروز» — سنتز هشدارهای هم‌زمان (توصیهٔ مرحله ۱: B-3) ─── */}
      {showSynthesis && (
        <div className="flex flex-wrap items-start gap-3 rounded-2xl bg-slate-900 px-5 py-4 text-white shadow-md">
          <Activity className="mt-0.5 h-6 w-6 shrink-0 text-cyan-300" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black text-cyan-200">تصویر بالینی امروز — هم‌ارزی {faNum(themeCount)} مضمون باز</p>
            <p className="mt-1 text-[13px] leading-6 text-slate-200">
              {ruptureWithSymptoms ? (
                <>
                  الگوی هم‌زمانِ «<span className="font-bold text-white">تضعیف اتحاد درمانی</span>» و «
                  <span className="font-bold text-white">{hasDeterioration ? "تشدید علائم" : "توقف پیشرفت"}</span>»
                  روی این پرونده دیده می‌شود. پیش از ادامهٔ پروتکل درمان، در جلسهٔ بعد ابتدا رابطهٔ درمانی را بررسی کنید
                  (گفت‌وگو دربارهٔ خودِ درمان و هرگونه نارضایتی مراجع). این جمع‌بندی خودکار، فرضیهٔ بالینی است — نه تشخیص.
                </>
              ) : (
                <>
                  چند مضمون هشدار به‌طور هم‌زمان باز است
                  {hasSafety && " (شامل ایمنی)"}. مرور توأمان الگوها پیش از تصمیم بعدی توصیه می‌شود.
                  این جمع‌بندی خودکار، فرضیهٔ بالینی است — نه تشخیص.
                </>
              )}
            </p>
          </div>
          {hasAllianceIssue && (
            <Link
              href="#trend-SRS"
              className="shrink-0 rounded-xl border border-cyan-400/50 bg-cyan-500/10 px-4 py-2 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/20"
            >
              مشاهدهٔ روند اتحاد درمانی
            </Link>
          )}
        </div>
      )}

      {/* ─── سربرگ فشردهٔ پرونده ─── */}
      <SectionCard className="!p-4 sm:!p-5">
        <div className="flex flex-wrap items-center gap-4">
          {/* آواتار */}
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-cyan-700 text-2xl font-black text-white">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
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
                  رضایت ثبت‌شده
                </span>
              ) : (
                <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-600">
                  رضایت هنوز ثبت نشده
                </span>
              )}
            </div>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
              <span>شناسه ناشناس: <span dir="ltr" className="font-mono text-slate-500">{summary.client.pseudonymCode}</span></span>
              {summary.client.phone && (
                <span>موبایل: <span dir="ltr" className="font-mono text-slate-500">{faNum(summary.client.phone)}</span></span>
              )}
              <span>شروع درمان: {jDate(new Date(summary.client.therapyStartISO))}</span>
              {summary.client.primaryDx && <span>تشخیص اولیه: <span className="text-slate-500">{summary.client.primaryDx}</span></span>}
              {summary.client.tags && <span>برچسب‌ها: <span className="text-slate-500">{summary.client.tags}</span></span>}
              {summary.client.phone && summary.consent && (
                <span className="text-slate-300">رضایت: {jDate(new Date(summary.consent.acceptedAtISO))}</span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ClientActions clientId={summary.client.id} status={summary.client.status} displayName={summary.client.displayName} />
          </div>
        </div>

        {/* اکشن‌های اصلی پرونده */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          {/* ارسال سریع بستهٔ پیش‌فرض — پرتکرارترین کار روزانه (توصیهٔ مرحله ۱: B-7) */}
          <QuickSend
            clientId={summary.client.id}
            instruments={instruments.map((i) => ({ code: i.code, titleFa: i.titleFa, estMinutes: i.estMinutes }))}
            defaults={defaults}
          />
          <Link
            href={`/clients/${summary.client.id}/intake`}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-bold transition hover:bg-cyan-50 ${
              summary.intake
                ? "border-teal-600/40 text-teal-700"
                : "border-cyan-700 bg-cyan-50 text-cyan-800"
            }`}
            title={summary.intake ? `آخرین ذخیره: ${jDate(new Date(summary.intake.updatedAtISO))}` : "تکمیل نشده"}
          >
            <ClipboardList className="h-4 w-4" />
            فرم پذیرش {summary.intake ? "(تکمیل‌شده)" : "(تکمیل نشده)"}
          </Link>
          <Link
            href={`/clients/${summary.client.id}/notes`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-700 px-4 py-2 text-sm font-bold text-cyan-800 transition hover:bg-cyan-50"
          >
            <NotebookPen className="h-4 w-4" />
            یادداشت‌های جلسه {faNum(summary.noteCount) !== "۰" ? `(${faNum(summary.noteCount)})` : ""}
          </Link>
          <Link
            href={`/clients/${summary.client.id}/report`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-700 px-4 py-2 text-sm font-bold text-cyan-800 transition hover:bg-cyan-50"
          >
            <FileDown className="h-4 w-4" />
            گزارش و چاپ / PDF
          </Link>
        </div>
      </SectionCard>

      {/* ─── نوار تب‌ها ─── */}
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((tb) => {
          const active = tb.key === tab;
          const badge =
            tb.key === "history"
              ? summary.history.filter((h) => h.status === "completed").length
              : tb.key === "send"
                ? summary.pendingForms.length
                : 0;
          return (
            <Link
              key={tb.key}
              href={tabHref(tb.key)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                active
                  ? "bg-cyan-700 text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tb.label}
              {badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-black ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {faNum(badge)}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      {/* ═══════════════ تب ۱: خلاصهٔ جلسه ═══════════════ */}
      {tab === "summary" && (
        <div className="space-y-4">
          {/* کاشی‌های نگاه سریع — نوار رنگی هم‌خانوادهٔ باند شدت (بازبینی مرحله ۱: C-2) */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {summary.trends.map((tr) =>
              tr.latest ? (
                <Link
                  key={tr.code}
                  href={`#trend-${tr.code}`}
                  className="group rounded-2xl border border-slate-200 border-s-4 bg-white p-4 shadow-sm transition hover:border-cyan-300 hover:shadow"
                  style={{
                    borderInlineStartColor:
                      BAND_STYLES[tr.latest.band?.color as keyof typeof BAND_STYLES]?.hex ?? "#e2e8f0",
                  }}
                  title={`روند ${tr.titleFa}`}
                >
                  <p className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                    <span dir="ltr" className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">{tr.code}</span>
                    <span className="truncate">{tr.titleFa}</span>
                  </p>
                  <div className="mt-2 flex items-end justify-between gap-2">
                    <span className="text-3xl font-black leading-none text-slate-900">{faNum(tr.latest.raw)}</span>
                    <span className="flex flex-col items-end gap-1">
                      <BandBadge band={tr.latest.band} />
                      <DeltaBadge change={tr.latest.change} direction={tr.direction} />
                    </span>
                  </div>
                </Link>
              ) : null
            )}

            <Link
              href="#alerts"
              className={`rounded-2xl border p-4 shadow-sm transition hover:shadow ${
                hasCritical
                  ? "border-red-200 bg-red-50 hover:border-red-300"
                  : summary.openAlerts.length > 0
                    ? "border-amber-200 bg-amber-50 hover:border-amber-300"
                    : "border-emerald-200 bg-emerald-50"
              }`}
            >
              <p className="text-xs font-bold text-slate-500">هشدارهای باز</p>
              <div className="mt-2 flex items-end justify-between">
                <span className={`text-3xl font-black leading-none ${hasCritical ? "text-red-700" : summary.openAlerts.length > 0 ? "text-amber-700" : "text-emerald-700"}`}>
                  {faNum(summary.openAlerts.length)}
                </span>
                <span className="text-[11px] font-bold text-slate-400">
                  {hasCritical ? "شامل بحرانی" : summary.openAlerts.length > 0 ? "رسیدگی شود" : "بدون هشدار"}
                </span>
              </div>
            </Link>

            <Link
              href={tabHref("send")}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-cyan-300 hover:shadow"
            >
              <p className="text-xs font-bold text-slate-500">فرم‌های در انتظار مراجع</p>
              <div className="mt-2 flex items-end justify-between">
                <span className="text-3xl font-black leading-none text-slate-900">{faNum(summary.pendingForms.length)}</span>
                <span className="text-[11px] font-bold text-slate-400">{summary.pendingForms.length > 0 ? "ارسال و پیگیری" : "بدون فرم فعال"}</span>
              </div>
            </Link>

            <Link
              href={`/clients/${id}/notes`}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-cyan-300 hover:shadow"
            >
              <p className="text-xs font-bold text-slate-500">یادداشت‌های جلسه</p>
              <div className="mt-2 flex items-end justify-between">
                <span className="text-3xl font-black leading-none text-slate-900">{faNum(summary.noteCount)}</span>
                <span className="inline-flex items-center text-[11px] font-bold text-cyan-700">
                  مشاهده <ChevronLeft className="h-3 w-3" />
                </span>
              </div>
            </Link>
          </div>

          {/* هشدارهای باز — ایمنی هر جلسه؛ تفکیک بصری هر نوع (توصیهٔ مرحله ۱: B-2) */}
          {summary.openAlerts.length > 0 && (
            <SectionCard id="alerts" title={`هشدارهای باز (${faNum(summary.openAlerts.length)})`}>
              <ul className="space-y-3">
                {summary.openAlerts.map((a) => {
                  const isSafety = a.type === "safety";
                  const isDropout = a.type === "dropout_risk";
                  const isDeterioration = a.type === "deterioration";
                  const Icon = isSafety
                    ? ShieldAlert
                    : isDropout
                      ? HeartCrack
                      : isDeterioration
                        ? TrendingUp
                        : Hourglass;
                  const iconCls = isSafety
                    ? "bg-red-100 text-red-600"
                    : isDropout
                      ? "bg-violet-100 text-violet-600"
                      : isDeterioration
                        ? "bg-orange-100 text-orange-600"
                        : "bg-amber-100 text-amber-600";
                  const borderBg = isSafety
                    ? "border-red-200 bg-red-50"
                    : isDropout
                      ? "border-violet-200 bg-violet-50/60"
                      : isDeterioration
                        ? "border-orange-200 bg-orange-50/60"
                        : "border-amber-200 bg-amber-50/60";
                  const textCls = isSafety
                    ? "text-red-800"
                    : isDropout
                      ? "text-violet-900"
                      : isDeterioration
                        ? "text-orange-900"
                        : "text-amber-900";
                  return (
                    <li key={a.id} className={`flex gap-3 rounded-xl border p-3 text-sm ${borderBg}`}>
                      <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconCls}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${ALERT_SEVERITY_STYLES[a.severity]?.chip}`}>
                            {ALERT_SEVERITY_STYLES[a.severity]?.label ?? a.severity}
                          </span>
                          <span className="text-xs font-black text-slate-700">{ALERT_TYPE_LABELS[a.type] ?? a.type}</span>
                          <span className="text-[11px] text-slate-400">{jDate(new Date(a.createdAtISO))}</span>
                        </div>
                        <p className={`mt-1.5 leading-6 ${textCls}`}>{a.message}</p>
                        {isSafety && (
                          <p className="mt-1.5 text-[11px] leading-5 text-red-500">
                            طبق پروتکل ایمنی، این هشدار تا رسیدگی درمانگر باز می‌ماند.
                          </p>
                        )}
                        {isDropout && (
                          <p className="mt-1.5 text-[11px] leading-5 text-violet-600">
                            اقدام پیشنهادی: پیش از ادامهٔ پروتکل، دربارهٔ خودِ رابطهٔ درمانی با مراجع گفت‌وگو کنید (ترمیم گسست).
                          </p>
                        )}
                        <div className="mt-2">
                          <AlertActions
                            alertId={a.id}
                            status="open"
                            showHint
                            trendHref={
                              a.instrumentCode && trendCodeSet.has(a.instrumentCode)
                                ? `#trend-${a.instrumentCode}`
                                : undefined
                            }
                          />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </SectionCard>
          )}

          {/* روند نمرات (AC4) */}
          {summary.trends.length === 0 ? (
            <EmptyState
              title="هنوز نوبت سنجشی ثبت نشده است"
              description="برای شروع سنجش مبتنی بر اندازه (MBC)، یک بستهٔ سنجش برای مراجع ارسال کنید؛ پس از تکمیل اولین فرم، روند نمرات و خلاصهٔ جلسه اینجا نمایش داده می‌شود."
              action={
                <Link
                  href={tabHref("send")}
                  className="mt-2 rounded-xl bg-cyan-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-cyan-800"
                >
                  ارسال اولین بستهٔ سنجش
                </Link>
              }
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {summary.trends.map((tr, i) => (
                <SectionCard
                  key={tr.code}
                  id={`trend-${tr.code}`}
                  /* آخرین نمودارِ فرد، تمام‌عرض — خانهٔ خالی حذف شود (توصیهٔ مرحله ۱: B-4) */
                  className={i === summary.trends.length - 1 && summary.trends.length % 2 === 1 ? "lg:col-span-2" : ""}
                  title={tr.titleFa}
                  extra={
                    tr.latest && <RciBadge rci={tr.latest.rci} reliable={tr.latest.reliableChange} />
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
              ))}
            </div>
          )}
        </div>
      )}

      {/* ═══════════════ تب ۲: تاریخچه و تفسیر ═══════════════ */}
      {tab === "history" && (
        <div className="space-y-4">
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
        </div>
      )}

      {/* ═══════════════ تب ۳: ارسال و زمان‌بندی ═══════════════ */}
      {tab === "send" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <SectionCard title="ارسال بسته سنجش">
              <SendAssessmentCard
                clientId={summary.client.id}
                instruments={instruments}
                defaults={defaults}
              />
            </SectionCard>

            <SectionCard title="زمان‌بندی دوره‌ای">
              <ScheduleControls
                clientId={summary.client.id}
                instruments={instruments.map((i) => ({ code: i.code, titleFa: i.titleFa }))}
                current={summary.schedules}
              />
            </SectionCard>
          </div>

          <div className="space-y-4">
            <SectionCard title={`فرم‌های در انتظار مراجع (${faNum(summary.pendingForms.length)})`}>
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
      )}
    </div>
  );
}
