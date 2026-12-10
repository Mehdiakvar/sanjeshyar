"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** تکمیل پروفایل + پذیرش شرایط (جریان ۴.۱) */
export default function OnboardingForm({ initialPhone }: { initialPhone: string }) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [specialty, setSpecialty] = useState("روان‌شناس بالینی");
  const [licenseNo, setLicenseNo] = useState("");
  const [accept, setAccept] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName,
          specialty,
          licenseNo,
          timezone: "Asia/Tehran",
          acceptTerms: accept,
          defaultInstruments: ["PHQ9", "GAD7", "SRS"],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "خطایی رخ داد");
        return;
      }
      router.replace("/caseload");
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  const valid = fullName.trim().length >= 3 && accept;

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-600">
        شماره موبایل شما: <span dir="ltr" className="font-bold">{initialPhone}</span>
      </div>

      <div>
        <label htmlFor="fullName" className="mb-1 block text-sm font-medium text-slate-700">
          نام و نام خانوادگی
        </label>
        <input
          id="fullName"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="مثلاً دکتر سارا محمدی"
          className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="specialty" className="mb-1 block text-sm font-medium text-slate-700">
            تخصص
          </label>
          <select
            id="specialty"
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 outline-none focus:border-cyan-600"
          >
            <option>روان‌شناس بالینی</option>
            <option>روان‌شناس مشاور</option>
            <option>مشاور خانواده</option>
            <option>روان‌پزشک</option>
            <option>سایر</option>
          </select>
        </div>
        <div>
          <label htmlFor="licenseNo" className="mb-1 block text-sm font-medium text-slate-700">
            شماره نظام (اختیاری)
          </label>
          <input
            id="licenseNo"
            dir="ltr"
            value={licenseNo}
            onChange={(e) => setLicenseNo(e.target.value)}
            placeholder="مثلاً ۱۲۳۴۵"
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">منطقه زمانی</label>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500">
          Asia/Tehran (پیش‌فرض)
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <input
          type="checkbox"
          checked={accept}
          onChange={(e) => setAccept(e.target.checked)}
          className="mt-1 h-5 w-5 accent-cyan-700"
        />
        <span className="text-sm leading-6 text-slate-700">
          شرایط استفاده و توافق‌نامه پردازش داده را می‌پذیرم. متن کامل در پایین همین صفحه آمده است.
        </span>
      </label>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
      )}

      <button
        onClick={submit}
        disabled={!valid || loading}
        className="w-full rounded-xl bg-cyan-700 py-3 font-bold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-40"
      >
        {loading ? "در حال ذخیره…" : "پذیرش و شروع"}
      </button>
    </div>
  );
}
