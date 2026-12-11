"use client";

import { useEffect, useRef, useState } from "react";
import type { DxEntry } from "@/lib/diagnoses-data";

/** جستجوی تشخیص DSM-5-TR (کد ICD-10-CM) + کد ICD-11 — تکمیل خودکار فرم پذیرش */
export default function DxSearchBox({
  value,
  onSelect,
  onClear,
  placeholder,
}: {
  value: { code: string; label: string; icd11: string } | null;
  onSelect: (entry: { code: string; label: string; icd11: string }) => void;
  onClear: () => void;
  placeholder?: string;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<DxEntry[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (q.trim().length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    timer.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/dx?q=${encodeURIComponent(q.trim())}`);
        const data = await res.json();
        setResults(Array.isArray(data.results) ? data.results : []);
        setOpen(true);
      } catch {
        /* بی‌صدا */
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [q]);

  // بستن دراپ‌داون با کلیک بیرون
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  if (value) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5">
        <span className="text-sm font-bold text-emerald-900">{value.label}</span>
        <span dir="ltr" className="rounded-lg bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-600">
          DSM-5-TR: {value.code}
        </span>
        {value.icd11 && (
          <span dir="ltr" className="rounded-lg bg-white px-2 py-0.5 font-mono text-xs font-bold text-sky-700">
            ICD-11: {value.icd11}
          </span>
        )}
        <button
          type="button"
          onClick={onClear}
          className="ms-auto rounded-lg border border-emerald-300 px-2.5 py-1 text-xs font-bold text-emerald-700 transition hover:bg-white"
        >
          تغییر / حذف
        </button>
      </div>
    );
  }

  return (
    <div ref={boxRef} className="relative">
      <input
        dir="rtl"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => results.length > 0 && setOpen(true)}
        placeholder={placeholder ?? "نام اختلال (فارسی/انگلیسی) یا کد، مثل F32.1 یا 6A70"}
        className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
      />
      {loading && (
        <span className="absolute end-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">…</span>
      )}
      {open && results.length > 0 && (
        <ul className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
          {results.map((d) => (
            <li key={d.code}>
              <button
                type="button"
                onClick={() => {
                  onSelect({ code: d.code, label: d.fa, icd11: d.icd11 ?? "" });
                  setQ("");
                  setResults([]);
                  setOpen(false);
                }}
                className="flex w-full flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-start transition hover:bg-cyan-50"
              >
                <span className="text-sm font-bold text-slate-800">{d.fa}</span>
                <span dir="ltr" className="font-mono text-[11px] text-slate-500">{d.code}</span>
                {d.icd11 && (
                  <span dir="ltr" className="rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-700">
                    ICD-11 {d.icd11}
                  </span>
                )}
                <span className="w-full text-[11px] text-slate-400" dir="ltr">{d.en}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && !loading && q.trim().length >= 2 && results.length === 0 && (
        <div className="absolute z-30 mt-1 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-lg">
          موردی یافت نشد — نام را کوتاه‌تر یا با کد ICD-10 (مثل F32) جستجو کنید.
        </div>
      )}
    </div>
  );
}
