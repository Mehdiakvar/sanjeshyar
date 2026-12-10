"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { faNum } from "@/lib/fa";
import { Send } from "lucide-react";

type InstrumentLite = { id: string; code: string; titleFa: string; estMinutes: number; category: string };

/** ارسال بسته سنجش به مراجع (۴.۴ و ۴.۵) */
export default function SendAssessmentCard({
  clientId,
  instruments,
  defaults,
}: {
  clientId: string;
  instruments: InstrumentLite[];
  defaults: string[];
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>(
    defaults.filter((d) => instruments.some((i) => i.code === d))
  );
  const [expiresInHours, setExpiresInHours] = useState(72);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ link: string } | null>(null);

  function toggle(code: string) {
    setSelected((s) => (s.includes(code) ? s.filter((x) => x !== code) : [...s, code]));
  }

  async function send() {
    setError(null);
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/assessments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clientId, instrumentCodes: selected, expiresInHours }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "ارسال ناموفق بود");
        return;
      }
      setResult({ link: data.link });
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  const totalMinutes = instruments
    .filter((i) => selected.includes(i.code))
    .reduce((s, i) => s + i.estMinutes, 0);

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3">
        {instruments.map((i) => (
          <label
            key={i.code}
            className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm transition ${
              selected.includes(i.code)
                ? "border-cyan-600 bg-cyan-50"
                : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <input
              type="checkbox"
              checked={selected.includes(i.code)}
              onChange={() => toggle(i.code)}
              className="mt-0.5 h-4 w-4 accent-cyan-700"
            />
            <span>
              <span className="block font-bold text-slate-800" dir="ltr">{i.code}</span>
              <span className="block text-xs leading-5 text-slate-500">{i.titleFa}</span>
            </span>
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-slate-600">
          اعتبار لینک:
          <select
            value={expiresInHours}
            onChange={(e) => setExpiresInHours(Number(e.target.value))}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-cyan-600"
          >
            <option value={24}>{faNum(24)} ساعت</option>
            <option value={48}>{faNum(48)} ساعت</option>
            <option value={72}>{faNum(72)} ساعت (پیش‌فرض)</option>
            <option value={168}>{faNum(1)} هفته</option>
          </select>
        </label>
        <span className="text-xs text-slate-400">
          زمان تقریبی برای مراجع: {faNum(totalMinutes || 0)} دقیقه
        </span>
        <button
          onClick={send}
          disabled={selected.length === 0 || loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send size={15} />
          {loading ? "در حال ارسال…" : "ارسال پیامک فرم"}
        </button>
      </div>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>
      )}

      {result && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <p className="font-bold">فرم‌ها پیامک شد.</p>
          <p className="mt-1 leading-6">
            برای استفاده در مطب (تبلت) یا آزمایش، لینک مستقیم فرم اول:{" "}
            <a
              href={result.link}
              target="_blank"
              rel="noreferrer"
              dir="ltr"
              className="break-all font-mono text-xs underline decoration-dotted"
            >
              {result.link}
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
