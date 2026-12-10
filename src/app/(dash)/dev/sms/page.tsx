import { prisma } from "@/lib/db";
import { getCurrentTherapist } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { maskPhone } from "@/lib/fa";
import { jDateTime } from "@/lib/jalali";
import { SectionCard } from "@/components/ui";

export const metadata = { title: "صندوق پیامک توسعه" };

/**
 * صندوق پیامک محیط توسعه — فقط وقتی SMS_PROVIDER=console فعال است.
 * در استقرار عملیاتی این صفحه حذف می‌شود و درگاه پیامک داخلی (کاوه‌نگار/...) وصل می‌گردد.
 */
export default async function DevSmsPage() {
  const t = await getCurrentTherapist();
  if (!t) return null;
  if (process.env.SMS_PROVIDER !== "console") {
    return (
      <SectionCard title="صندوق پیامک توسعه">
        <p className="text-sm text-slate-500">ارائه‌دهنده پیامک واقعی فعال است؛ این صفحه کاربردی ندارد.</p>
      </SectionCard>
    );
  }

  const logs = await prisma.smsLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  await logAudit({ actorId: t.id, actorRole: "therapist", action: "sms_outbox_view", entity: "SmsLog", meta: { count: logs.length } });

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-800">
        <strong>حالت توسعه:</strong> پیامک واقعی ارسال نمی‌شود؛ متن پیام‌ها اینجا ثبت می‌شود تا بتوانید کد ورود و
        لینک فرم مراجعان را باز کنید. در استقرار عملیاتی، ارائه‌دهنده داخلی (مثل کاوه‌نگار) با قرارداد پردازش
        داده جایگزین این حالت می‌شود.
      </div>

      <SectionCard title={`آخرین پیام‌ها (${logs.length})`}>
        {logs.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-400">هنوز پیامی ارسال نشده است.</p>
        ) : (
          <ul className="space-y-3">
            {logs.map((m) => {
              const link = m.message.match(/https?:\/\/\S+/)?.[0] ?? null;
              return (
                <li key={m.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span dir="ltr" className="font-mono font-bold">{maskPhone(m.to)}</span>
                    <span>{jDateTime(m.createdAt)}</span>
                  </div>
                  <p className="pre-wrap-fa mt-2 text-sm leading-7 text-slate-700">{m.message}</p>
                  {link && (
                    <a
                      href={link}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block rounded-lg bg-cyan-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-cyan-800"
                    >
                      بازکردن فرم در تب جدید
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>
    </div>
  );
}
