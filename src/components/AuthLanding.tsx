import LoginForm from "@/components/LoginForm";
import { APP_NAME, APP_TAGLINE, DISCLAIMER_TEXT } from "@/lib/constants";

/** لندینگ ورود درمانگر — مشترک بین / و /login */
export default function AuthLanding() {
  return (
    <main className="min-h-dvh bg-gradient-to-b from-cyan-50 via-slate-50 to-slate-100">
      <div className="mx-auto flex min-h-dvh max-w-5xl flex-col items-center justify-center gap-10 px-4 py-10 lg:flex-row lg:gap-20">
        <section className="max-w-md text-center lg:text-start">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-700 text-3xl font-black text-white shadow-lg shadow-cyan-700/30 lg:mx-0">
            س
          </div>
          <h1 className="text-3xl font-black text-slate-900">{APP_NAME}</h1>
          <p className="mt-3 text-lg leading-8 text-slate-600">{APP_TAGLINE}</p>
          <ul className="mt-6 space-y-3 text-start text-slate-600">
            <li className="flex items-start gap-2">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-cyan-600" />
              سنجش دوره‌ای شدت علائم و رضایت مراجع با نمره‌گذاری خودکار
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-cyan-600" />
              هشدار زودهنگام برای بدتر شدن، گیر کردن درمان و ریسک ترک
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-cyan-600" />
              فرم فارسی و راست‌به‌چپ برای مراجع، بدون نیاز به نصب اپ
            </li>
            <li className="flex items-start gap-2">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-cyan-600" />
              پروتکل ایمنی برای پاسخ‌های پرخطر
            </li>
          </ul>
          <p className="mt-6 text-xs leading-6 text-slate-400">{DISCLAIMER_TEXT}</p>
        </section>

        <section className="w-full max-w-sm">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60">
            <h2 className="text-xl font-bold text-slate-900">ورود درمانگر</h2>
            <p className="mt-1 text-sm text-slate-500">
              با شماره موبایل وارد شوید؛ کد تأیید برایتان پیامک می‌شود.
            </p>
            <LoginForm />
          </div>
          <p className="mt-4 text-center text-xs leading-6 text-slate-400">
            مراجع هستید؟ لینک فرم‌ها از طریق پیامک برای شما ارسال می‌شود و نیازی به ثبت‌نام ندارید.
          </p>
        </section>
      </div>
    </main>
  );
}
