import { redirect } from "next/navigation";
import { getCurrentTherapist } from "@/lib/session";
import OnboardingForm from "@/components/OnboardingForm";
import { APP_NAME } from "@/lib/constants";

export const metadata = { title: "تکمیل پروفایل" };

const TERMS = `با پذیرش این شرایط تأیید می‌کنم که:

۱) به‌عنوان درمانگر مسئول بالینی، داده‌های مراجعانم را صرفاً برای پیگیری روند درمان در این سامانه ثبت می‌کنم و محرمانگی آن را رعایت می‌کنم.

۲) این سامانه ابزار پشتیبان تصمیم بالینی است و تشخیص نمی‌دهد؛ مسئولیت هر تصمیم درمانی و پیگیری هشدارها با من است.

۳) پیش از ارسال هر فرم، رضایت آگاهانه مراجع از طریق سامانه ثبت می‌شود و در صورت درخواست، داده او حذف یا ناشناس‌سازی خواهد شد.

۴) متن پیام حمایتی و شماره‌های اورژansi پیش‌فرض باید توسط مشاور بالینی/حقوقی من تأیید شود.

۵) الزامات نگهداری داده سلامت در ایران (سازمان نظام روان‌شناسی و مشاوره، وزارت بهداشت) پیش از انتشار عملیاتی نهایی می‌شود.`;

export default async function OnboardingPage() {
  const t = await getCurrentTherapist();
  if (!t) redirect("/login");
  if (t.fullName && t.termsAcceptedAt) redirect("/caseload");

  return (
    <main className="min-h-dvh bg-gradient-to-b from-cyan-50 to-slate-50">
      <div className="mx-auto max-w-lg px-4 py-10">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-700 text-2xl font-black text-white">
            س
          </div>
          <h1 className="text-2xl font-black text-slate-900">خوش آمدید به {APP_NAME}</h1>
          <p className="mt-2 text-sm text-slate-500">
            برای شروع، پروفایل حرفه‌ای خود را تکمیل کنید و شرایط استفاده را بپذیرید.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60">
          <OnboardingForm initialPhone={t.phone} />
        </div>
        <details className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
          <summary className="cursor-pointer font-medium text-slate-800">
            متن کامل شرایط استفاده و توافق‌نامه پردازش داده
          </summary>
          <div className="mt-3 space-y-2 leading-7">
            {TERMS.split("\n\n").map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </details>
      </div>
    </main>
  );
}
