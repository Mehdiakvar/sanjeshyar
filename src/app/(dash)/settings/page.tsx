import { getCurrentTherapist } from "@/lib/session";
import { listInstruments } from "@/lib/queries";
import { prisma } from "@/lib/db";
import SettingsForm from "@/components/SettingsForm";
import { SectionCard } from "@/components/ui";
import { SESSION_IDLE_MINUTES } from "@/lib/constants";
import { jDateWeekday } from "@/lib/jalali";
import { faNum } from "@/lib/fa";
import { parseAlertSettings } from "@/lib/scoring";

export const metadata = { title: "تنظیمات" };

export default async function SettingsPage() {
  const t = await getCurrentTherapist();
  if (!t) return null;

  const [instruments, sessionCount] = await Promise.all([
    listInstruments(),
    prisma.therapistSession.count({ where: { therapistId: t.id } }),
  ]);
  const activeInstruments = instruments.filter((i) => i.active);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-xl font-black text-slate-900">تنظیمات</h1>

      <SectionCard title="پروفایل حرفه‌ای">
        <SettingsForm
          therapist={{
            fullName: t.fullName ?? "",
            specialty: t.specialty ?? "",
            licenseNo: t.licenseNo ?? "",
            safetyMessage: t.safetyMessage ?? "",
          }}
          instruments={activeInstruments.map((i) => ({ code: i.code, titleFa: i.titleFa }))}
          defaults={Array.isArray(t.defaultInstruments) ? (t.defaultInstruments as string[]) : ["PHQ9", "GAD7", "SRS"]}
          alertRules={parseAlertSettings(t.alertSettings)}
        />
      </SectionCard>

      <SectionCard title="امنیت نشست">
        <ul className="space-y-2 text-sm leading-6 text-slate-600">
          <li>• ورود با کد یک‌بارمصرف پیامکی و کوکی امن httpOnly.</li>
          <li>• خروج خودکار پس از {faNum(SESSION_IDLE_MINUTES)} دقیقه بی‌فعالیتی (نشست لغزان).</li>
          <li>• نشست‌های فعال شما: {faNum(sessionCount)} دستگاه.</li>
          <li>• امروز: {jDateWeekday(new Date())} — منطقه زمانی حساب: {t.timezone}</li>
        </ul>
      </SectionCard>

      <SectionCard title="میزبانی و داده">
        <ul className="space-y-2 text-sm leading-6 text-slate-600">
          <li>• شماره موبایل مراجعان با AES-256-GCM در حالت سکون رمزنگاری می‌شود.</li>
          <li>• توکن فرم‌ها یک‌بارمصرف و انقضادار است و در پایگاه داده فقط هش آن نگهداری می‌شود.</li>
          <li>• الزام میزبانی داخل ایران و اتصال درگاه پیامک داخلی پیش از انتشار عملیاتی با مشاور حقوقی نهایی
            می‌شود (بخش ۹.۳ PRD).</li>
        </ul>
      </SectionCard>
    </div>
  );
}
