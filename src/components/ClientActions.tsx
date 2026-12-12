"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

/** اقدامات مدیریت مراجع: تغییر وضعیت و حذف کامل داده (AC7) */
export default function ClientActions({
  clientId,
  status,
  displayName,
}: {
  clientId: string;
  status: string;
  displayName: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function setStatus(newStatus: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/clients/${clientId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "خطا در تغییر وضعیت");
        return;
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function erase() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/clients/${clientId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "حذف ناموفق بود");
        setConfirming(false);
        return;
      }
      router.replace("/caseload");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {status !== "active" && (
          <button
            onClick={() => setStatus("active")}
            disabled={loading}
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
          >
            فعال‌سازی
          </button>
        )}
        {status === "active" && (
          <button
            onClick={() => setStatus("paused")}
            disabled={loading}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            مکث موقت
          </button>
        )}
        <button
          onClick={() => setStatus("discharged")}
          disabled={loading || status === "discharged"}
          className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-100"
        >
          ختم درمان
        </button>
      </div>

      {/* اقدامات مخرب — تاشو و دور از دسترسِ کلیک‌های روزانه (توصیهٔ مرحله ۱: B-5) */}
      <details className="group">
        <summary className="inline-flex w-fit cursor-pointer list-none items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-bold text-slate-400 transition hover:text-red-500">
          اقدامات مدیریتی
          <ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" />
        </summary>
        <div className="mt-2">
          <button
            onClick={() => setConfirming(true)}
            className="rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
          >
            حذف کامل داده‌ها
          </button>
        </div>
      </details>

      {confirming && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm">
          <p className="font-bold text-red-800">حذف کامل داده مراجع «{displayName}»</p>
          <p className="mt-2 leading-6 text-red-700">
            همه پاسخ‌های بالینی، نمره‌ها، هشدارها و رضایت‌نامه حذف و اطلاعات شناسایی‌کننده ناشناس‌سازی می‌شود.
            این عملیات بازگشت‌پذیر نیست و در رخدادنامه ثبت خواهد شد.
          </p>
          <p className="mt-2 text-red-700">
            برای تأیید، نام مراجع را دقیقاً وارد کنید: <span className="font-mono font-bold">{displayName}</span>
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              className="rounded-xl border border-red-300 bg-white px-3 py-2 outline-none"
            />
            <button
              onClick={erase}
              disabled={confirmText !== displayName || loading}
              className="rounded-xl bg-red-600 px-4 py-2 font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              حذف نهایی
            </button>
            <button
              onClick={() => {
                setConfirming(false);
                setConfirmText("");
              }}
              className="rounded-xl border border-slate-200 px-3 py-2 text-slate-600 hover:bg-white"
            >
              انصراف
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
