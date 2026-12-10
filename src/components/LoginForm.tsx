"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { normalizePhone, toEnDigits } from "@/lib/fa";

/** فرم ورود دو مرحله‌ای: موبایل ← کد یک‌بارمصرف */
export default function LoginForm() {
  const router = useRouter();
  const phoneRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [codeTouched, setCodeTouched] = useState(false);

  function startCountdown() {
    setResendIn(60);
    const t = setInterval(() => {
      setResendIn((s) => {
        if (s <= 1) {
          clearInterval(t);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }

  async function requestCode() {
    setError(null);
    const p = normalizePhone(phone);
    if (!p) {
      // به‌جای بی‌اثر ماندن دکمه، راهنمای شماره را نشان بده
      setPhoneTouched(true);
      phoneRef.current?.focus();
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone: p }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "خطایی رخ داد");
        return;
      }
      setDevCode(data.devCode ?? null);
      setStep("code");
      setCodeTouched(false);
      startCountdown();
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  async function verify() {
    setError(null);
    const c = toEnDigits(code).replace(/\D/g, "");
    if (c.length !== 6) {
      setCodeTouched(true);
      codeRef.current?.focus();
      return;
    }
    const p = normalizePhone(phone);
    if (!p) {
      setStep("phone");
      setPhoneTouched(true);
      phoneRef.current?.focus();
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone: p, code: c }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "کد نادرست است");
        return;
      }
      router.replace(data.needsProfile ? "/onboarding" : "/caseload");
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  const phoneValid = Boolean(normalizePhone(phone));
  const codeValid = /^\d{6}$/.test(toEnDigits(code));

  return (
    <div className="mt-5 space-y-4">
      {step === "phone" && (
        <>
          <label className="block text-sm font-medium text-slate-700" htmlFor="phone">
            شماره موبایل
          </label>
          <input
            id="phone"
            ref={phoneRef}
            dir="ltr"
            inputMode="tel"
            autoComplete="tel"
            placeholder="09xxxxxxxxx"
            value={phone}
            onChange={(e) => {
              // ارقام فارسی/عربی هم پذیرفته می‌شود و به لاتین تبدیل می‌گردد
              setPhone(toEnDigits(e.target.value).replace(/[^\d+]/g, ""));
            }}
            onKeyDown={(e) => e.key === "Enter" && requestCode()}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-start text-lg tracking-widest outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
          />
          {phoneTouched && !phoneValid ? (
            <p className="text-xs leading-5 text-amber-700">
              شماره معتبر نیست. نمونه: <span dir="ltr">۰۹۱۲۱۲۳۴۵۶۷</span> — قالب‌های{" "}
              <span dir="ltr">+98912…</span> و <span dir="ltr">912…</span> (بدون صفر اول) هم قبول
              می‌شوند.
            </p>
          ) : (
            <p className="text-xs text-slate-400">
              قالب‌های ۰۹… ، +98… و بدون صفر اول همه قبول هستند.
            </p>
          )}
          <button
            onClick={requestCode}
            disabled={loading}
            className="w-full rounded-xl bg-cyan-700 py-3 font-bold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? "در حال ارسال…" : "دریافت کد تأیید"}
          </button>
        </>
      )}

      {step === "code" && (
        <>
          <p className="text-sm text-slate-500">
            کد ۶ رقمی ارسال‌شده به <span dir="ltr" className="font-medium">{phone}</span> را وارد کنید.
          </p>
          {devCode && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <span className="font-bold">حالت توسعه:</span> پیامک واقعی ارسال نمی‌شود؛ کد شما:{" "}
              <button
                type="button"
                dir="ltr"
                onClick={() => {
                  setCode(devCode);
                  codeRef.current?.focus();
                }}
                className="select-all rounded-lg border border-amber-300 bg-white px-2 py-0.5 font-mono text-base font-bold text-amber-900 transition hover:bg-amber-100"
                title="برای وارد‌کردن خودکار، روی کد کلیک کنید"
              >
                {devCode}
              </button>
              <span className="ms-1 text-[11px] text-amber-600">(کلیک = وارد‌کردن خودکار)</span>
            </div>
          )}
          <input
            ref={codeRef}
            dir="ltr"
            inputMode="numeric"
            placeholder="- - - - - -"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(toEnDigits(e.target.value).replace(/\D/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && verify()}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
          />
          {codeTouched && !codeValid && (
            <p className="text-xs text-amber-700">کد باید ۶ رقم باشد.</p>
          )}
          <button
            onClick={verify}
            disabled={loading}
            className="w-full rounded-xl bg-cyan-700 py-3 font-bold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? "در حال بررسی…" : "ورود"}
          </button>
          <div className="flex items-center justify-between text-sm">
            <button
              onClick={() => {
                setStep("phone");
                setCode("");
                setDevCode(null);
              }}
              className="text-slate-500 hover:text-slate-800"
            >
              تغییر شماره
            </button>
            {resendIn > 0 ? (
              <span className="text-slate-400">ارسال مجدد تا {resendIn} ثانیه</span>
            ) : (
              <button onClick={requestCode} className="font-medium text-cyan-700 hover:text-cyan-900">
                ارسال مجدد کد
              </button>
            )}
          </div>
        </>
      )}

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
      )}
    </div>
  );
}
