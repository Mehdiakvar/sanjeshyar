"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send, Zap } from "lucide-react";
import { faNum } from "@/lib/fa";

type InstrumentLite = { code: string; titleFa: string; estMinutes: number };

/**
 * ارسال سریع بستهٔ پیش‌فرض از تب خلاصهٔ جلسه (بهبود UX — پرتکرارترین کار روزانه)
 * همان API و همان منطق ارسال؛ فقط میان‌بر. سفارشی‌سازی کامل همچنان در تب «ارسال و زمان‌بندی» است.
 */
export default function QuickSend({
  clientId,
  instruments,
  defaults,
}: {
  clientId: string;
  instruments: InstrumentLite[];
  defaults: string[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [expiresInHours, setExpiresInHours] = useState(72);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ count: number; link: string } | null>(null);

  const chosen = instruments.filter((i) => defaults.includes(i.code));
  const totalMinutes = chosen.reduce((s, i) => s + i.estMinutes, 0);

  async function send() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/assessments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clientId, instrumentCodes: defaults, expiresInHours }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "ارسال ناموفق بود");
        return;
      }
      setDone({ count: defaults.length, link: data.link });
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  // بستهٔ پیش‌فرض خالی است یا آزمونی فعال نیست → دکمه به تب ارسال کامل هدایت کند
  if (chosen.length === 0) {
    return (
      <button
        onClick={() => router.push(`?tab=send`)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-700 px-4 py-2.5 text-sm font-bold text-cyan-800 transition hover:bg-cyan-50"
      >
        <Send className="h-4 w-4" />
        ارسال بستهٔ سنجش
      </button>
    );
  }

  return (
    <div className="space-y-2">
      {!open && !done && (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-cyan-800"
        >
          <Zap className="h-4 w-4" />
          ارسال بستهٔ پیش‌فرض ({faNum(chosen.length)} آزمون)
        </button>
      )}

      {open && !done && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-bold text-slate-800">ارسال بستهٔ پیش‌فرض به مراجع</p>
          <ul className="mt-2 space-y-1 text-xs text-slate-600">
            {chosen.map((i) => (
              <li key={i.code} className="flex items-center gap-2">
                <span dir="ltr" className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                  {i.code}
                </span>
                {i.titleFa}
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-600">
              اعتبار لینک:
              <select
                value={expiresInHours}
                onChange={(e) => setExpiresInHours(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs outline-none focus:border-cyan-600"
              >
                <option value={24}>{faNum(24)} ساعت</option>
                <option value={48}>{faNum(48)} ساعت</option>
                <option value={72}>{faNum(72)} ساعت (پیش‌فرض)</option>
                <option value={168}>{faNum(1)} هفته</option>
              </select>
            </label>
            <span className="text-[11px] text-slate-400">
              زمان تقریبی مراجع: {faNum(totalMinutes)} دقیقه
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              onClick={send}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 px-5 py-2 text-sm font-bold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
              {loading ? "در حال ارسال…" : "ارسال پیامک"}
            </button>
            <button
              onClick={() => setOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
            >
              انصراف
            </button>
            <a
              href="?tab=send"
              className="text-xs font-bold text-cyan-700 underline decoration-dotted"
            >
              سفارشی‌سازی بسته (تب ارسال)
            </a>
          </div>
          {error && (
            <p className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
          )}
        </div>
      )}

      {done && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <p className="font-bold">
            {faNum(done.count)} فرم برای مراجع پیامک شد.
          </p>
          <p className="mt-1 text-xs leading-6">
            لینک مستقیم (مطب/آزمایش):{" "}
            <a href={done.link} target="_blank" rel="noreferrer" dir="ltr" className="break-all font-mono text-xs underline decoration-dotted">
              {done.link}
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
