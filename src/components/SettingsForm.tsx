"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { faNum, toEnDigits } from "@/lib/fa";

type AlertRules = {
  rciCutoff: number;
  noProgressSessions: number;
  dropoutDrop: number;
  disabledTypes: string[];
};

/** فرم تنظیمات درمانگر (پیام ایمنی، بسته پیش‌فرض، قوانین هشدار، پروفایل) */
export default function SettingsForm({
  therapist,
  instruments,
  defaults,
  alertRules,
}: {
  therapist: { fullName: string; specialty: string; licenseNo: string; safetyMessage: string };
  instruments: { code: string; titleFa: string }[];
  defaults: string[];
  alertRules: AlertRules;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(therapist.fullName);
  const [specialty, setSpecialty] = useState(therapist.specialty);
  const [licenseNo, setLicenseNo] = useState(therapist.licenseNo);
  const [safetyMessage, setSafetyMessage] = useState(therapist.safetyMessage);
  const [bundle, setBundle] = useState<string[]>(defaults);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // قوانین هشدار (۶.۳) — پیکربندی‌پذیر با مقادیر پیش‌فرض
  const [rciCutoff, setRciCutoff] = useState(String(alertRules.rciCutoff));
  const [noProgressSessions, setNoProgressSessions] = useState(String(alertRules.noProgressSessions));
  const [dropoutDrop, setDropoutDrop] = useState(String(alertRules.dropoutDrop));
  const [disabledTypes, setDisabledTypes] = useState<string[]>(alertRules.disabledTypes);

  const TOGGLES: { key: string; label: string; hint: string }[] = [
    {
      key: "deterioration",
      label: "هشدار بدتر شدن علائم",
      hint: "افزایش/افت معنادار نمره نسبت به نوبت قبل (ملاک: RCI)",
    },
    {
      key: "no_progress",
      label: "هشدار نبود پیشرفت",
      hint: "عدم کاهش معنادار پس از N نوبت سنجش",
    },
    {
      key: "dropout_risk",
      label: "هشدار ریسک ترک درمان",
      hint: "افت ناگهانی سنجه اتحاد/رضایت یا افت زیر آستانه",
    },
  ];

  async function save() {
    setError(null);
    setSaved(false);
    setLoading(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName,
          specialty,
          licenseNo,
          safetyMessage,
          defaultInstruments: bundle,
          alertSettings: {
            rciCutoff: Number(toEnDigits(rciCutoff)),
            noProgressSessions: Number(toEnDigits(noProgressSessions)),
            dropoutDrop: Number(toEnDigits(dropoutDrop)),
            disabledTypes,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "ذخیره ناموفق بود");
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  const numInput =
    "w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-cyan-600";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <label className="mb-1 block text-sm font-medium text-slate-700">نام و نام خانوادگی</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={numInput}
          />
        </div>
        <div className="sm:col-span-1">
          <label className="mb-1 block text-sm font-medium text-slate-700">تخصص</label>
          <input
            value={specialty}
            onChange={(e) => setSpecialty(e.target.value)}
            className={numInput}
          />
        </div>
        <div className="sm:col-span-1">
          <label className="mb-1 block text-sm font-medium text-slate-700">شماره نظام</label>
          <input
            dir="ltr"
            value={licenseNo}
            onChange={(e) => setLicenseNo(e.target.value)}
            className={numInput}
          />
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">بسته پیش‌فرض سنجش (انتخاب اولیه هنگام ارسال)</label>
        <div className="flex flex-wrap gap-2">
          {instruments.map((i) => (
            <label
              key={i.code}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                bundle.includes(i.code)
                  ? "border-cyan-600 bg-cyan-50 text-cyan-800"
                  : "border-slate-200 text-slate-500 hover:bg-slate-50"
              }`}
            >
              <input
                type="checkbox"
                className="hidden"
                checked={bundle.includes(i.code)}
                onChange={() =>
                  setBundle((b) => (b.includes(i.code) ? b.filter((x) => x !== i.code) : [...b, i.code]))
                }
              />
              {i.code}
            </label>
          ))}
        </div>
      </div>

      {/* ─── قوانین هشدار — ۶.۳ PRD (فاز ۱) ─── */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
        <p className="mb-1 text-sm font-black text-slate-800">قوانین هشدار (بخش ۶.۳ PRD)</p>
        <p className="mb-3 text-xs leading-5 text-slate-500">
          مقادیر پیش‌فرض مطابق PRD است و برای شما قابل تنظیم است. هشدار ایمنی (critical) هرگز
          غیرقابل‌فعال‌شدن نیست.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              قطع معناداری RCI (پیش‌فرض ۱٫۹۶)
            </label>
            <input
              dir="ltr"
              inputMode="decimal"
              value={rciCutoff}
              onChange={(e) => setRciCutoff(toEnDigits(e.target.value).replace(/[^\d.]/g, ""))}
              className={numInput}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              حداقل نوبت برای هشدار «نبود پیشرفت» (پیش‌فرض ۵)
            </label>
            <input
              dir="ltr"
              inputMode="numeric"
              value={noProgressSessions}
              onChange={(e) => setNoProgressSessions(toEnDigits(e.target.value).replace(/\D/g, ""))}
              className={numInput}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              افت اتحاد برای هشدار ترک درمان (پیش‌فرض ۵)
            </label>
            <input
              dir="ltr"
              inputMode="numeric"
              value={dropoutDrop}
              onChange={(e) => setDropoutDrop(toEnDigits(e.target.value).replace(/\D/g, ""))}
              className={numInput}
            />
          </div>
        </div>
        <div className="mt-4 space-y-2">
          {TOGGLES.map((t) => (
            <label key={t.key} className="flex cursor-pointer items-start gap-2 rounded-xl bg-white px-3 py-2">
              <input
                type="checkbox"
                checked={!disabledTypes.includes(t.key)}
                onChange={(e) =>
                  setDisabledTypes((d) =>
                    e.target.checked ? d.filter((x) => x !== t.key) : [...d, t.key]
                  )
                }
                className="mt-0.5 h-4 w-4 accent-cyan-700"
              />
              <span>
                <span className="block text-sm font-bold text-slate-700">{t.label}</span>
                <span className="block text-xs text-slate-500">{t.hint}</span>
              </span>
            </label>
          ))}
          <label className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50/60 px-3 py-2">
            <input type="checkbox" checked disabled className="mt-0.5 h-4 w-4 accent-red-600" />
            <span>
              <span className="block text-sm font-bold text-red-700">هشدار ایمنی (critical)</span>
              <span className="block text-xs text-red-500">
                همیشه فعال — طبق پروتکل ایمنی ۶.۴ غیرقابل خاموش‌شدن است.
              </span>
            </span>
          </label>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-700">
          متن پیام حمایتی هشدار ایمنی (۶.۴)
        </label>
        <textarea
          value={safetyMessage}
          onChange={(e) => setSafetyMessage(e.target.value)}
          rows={8}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm leading-7 outline-none focus:border-cyan-600"
          placeholder="اگر خالی بماند، متن پیش‌فرض سامانه استفاده می‌شود."
        />
        <p className="mt-1 text-xs leading-5 text-slate-400">
          این متن به‌محض پاسخ پرخطر مراجع به او نمایش داده می‌شود و باید توسط مشاور بالینی/حقوقی شما تأیید شود.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={save}
          disabled={loading}
          className="rounded-xl bg-cyan-700 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-cyan-800 disabled:opacity-40"
        >
          {loading ? "در حال ذخیره…" : "ذخیره تنظیمات"}
        </button>
        {saved && <span className="text-sm font-bold text-emerald-600">ذخیره شد.</span>}
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>
    </div>
  );
}
