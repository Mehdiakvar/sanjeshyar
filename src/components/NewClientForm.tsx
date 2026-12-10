"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import JalaliDateInput, { formatJalaliParts } from "@/components/JalaliDateInput";
import { jalaliToISODate, todayJalali } from "@/lib/jalali";
import { normalizePhone, toEnDigits } from "@/lib/fa";

/** فرم افزودن مراجع (جریان ۴.۲) */
export default function NewClientForm() {
  const router = useRouter();
  const today = todayJalali();

  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState<{ jy: number; jm: number; jd: number } | null>(null);
  const [hasDob, setHasDob] = useState(false);
  const [start, setStart] = useState(today);
  const [primaryDx, setPrimaryDx] = useState("");
  const [tags, setTags] = useState("");
  const [requireDobCheck, setRequireDobCheck] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError(null);
    // اعتبارسنجی با پیام روشن — دکمه بی‌اثر نمی‌ماند
    if (displayName.trim().length < 2) {
      setError("نام مراجع را وارد کنید (حداقل ۲ حرف).");
      return;
    }
    const p = normalizePhone(phone);
    if (!p) {
      setError("شماره موبایل مراجع معتبر نیست — نمونه: ۰۹۱۲۱۲۳۴۵۶۷ (+98 و بدون صفر اول هم قبول است).");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          displayName,
          phone: p,
          dob: hasDob && dob ? jalaliToISODate(dob.jy, dob.jm, dob.jd) : null,
          therapyStartDateISO: jalaliToISODate(start.jy, start.jm, start.jd),
          primaryDx,
          tags,
          requireDobCheck: hasDob && Boolean(dob) && requireDobCheck,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "خطایی رخ داد");
        return;
      }
      router.push(`/clients/${data.client.id}`);
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  const phoneValid = Boolean(normalizePhone(phone));

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          نام یا نام مستعار مراجع <span className="text-red-500">*</span>
        </label>
        <input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="مثلاً خانم رضایی"
          className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          شماره موبایل مراجع <span className="text-red-500">*</span>
        </label>
        <input
          dir="ltr"
          inputMode="tel"
          value={phone}
          onChange={(e) => {
            // ارقام فارسی/عربی هم پذیرفته می‌شود
            setPhone(toEnDigits(e.target.value).replace(/[^\d+]/g, ""));
          }}
          placeholder="09xxxxxxxxx"
          className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-start outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
        />
        {phone.length >= 10 && !phoneValid ? (
          <p className="mt-1 text-xs text-amber-700">
            شماره معتبر نیست؛ قالب‌های ۰۹… ، +98… و بدون صفر اول همه قبول هستند.
          </p>
        ) : (
          <p className="mt-1 text-xs text-slate-400">رمزنگاری‌شده ذخیره می‌شود؛ پیامک فرم‌ها به این شماره ارسال می‌شود.</p>
        )}
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">تاریخ تولد (اختیاری)</label>
        {!hasDob ? (
          <button
            type="button"
            onClick={() => setHasDob(true)}
            className="rounded-xl border border-dashed border-slate-300 px-4 py-2 text-sm text-slate-500 hover:bg-slate-50"
          >
            + افزودن تاریخ تولد (برای احراز سبک در فرم‌ها)
          </button>
        ) : (
          <div className="space-y-2">
            <JalaliDateInput value={dob ?? { jy: today.jy - 25, jm: today.jm, jd: today.jd }} onChange={(v) => setDob(v)} optional />
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={requireDobCheck}
                disabled={!dob}
                onChange={(e) => setRequireDobCheck(e.target.checked)}
                className="h-4 w-4 accent-cyan-700"
              />
              قبل از بازکردن هر فرم، تأیید تاریخ تولد از مراجع خواسته شود (احراز سبک در کنار توکن)
            </label>
          </div>
        )}
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">تاریخ شروع درمان</label>
        <JalaliDateInput value={start} onChange={(v) => v && setStart(v)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">تشخیص اولیه (اختیاری)</label>
          <input
            value={primaryDx}
            onChange={(e) => setPrimaryDx(e.target.value)}
            placeholder="مثلاً افسردگی اساسی"
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">برچسب‌ها (اختیاری)</label>
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="جدا با کاما، مثلاً اضطراب، جلسه هفتگی"
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
          />
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
      )}

      <div className="flex gap-2">
        <button
          onClick={submit}
          disabled={loading}
          className="rounded-xl bg-cyan-700 px-6 py-3 font-bold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? "در حال ذخیره…" : "ثبت مراجع"}
        </button>
        <button
          onClick={() => router.back()}
          className="rounded-xl border border-slate-200 px-4 py-3 text-slate-600 transition hover:bg-slate-50"
        >
          انصراف
        </button>
      </div>
      {hasDob && dob && <p className="text-xs text-slate-400">تاریخ تولد انتخابی: {formatJalaliParts(dob)}</p>}
    </div>
  );
}
