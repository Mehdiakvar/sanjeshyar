"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { faNum } from "@/lib/fa";

const FREQ_LABELS: Record<string, string> = {
  none: "بدون تکرار",
  weekly: "هفتگی",
  biweekly: "دوهفته‌یکبار",
  per_session: "هر جلسه (دستی)",
  once: "یک‌بار",
};

/** تنظیم تناوب سنجش دوره‌ای برای هر مقیاس (موجودیت Schedule) */
export default function ScheduleControls({
  clientId,
  instruments,
  current,
}: {
  clientId: string;
  instruments: { code: string; titleFa: string }[];
  current: { instrumentCode: string; frequency: string; active: boolean }[];
}) {
  const router = useRouter();
  const [loadingCode, setLoadingCode] = useState<string | null>(null);

  async function setFrequency(code: string, frequency: string) {
    setLoadingCode(code);
    try {
      await fetch("/api/schedules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clientId, instrumentCode: code, frequency }),
      });
      router.refresh();
    } finally {
      setLoadingCode(null);
    }
  }

  return (
    <div className="space-y-2">
      {instruments.map((i) => {
        const s = current.find((c) => c.instrumentCode === i.code);
        const value = s && s.active ? s.frequency : "none";
        return (
          <div key={i.code} className="flex items-center justify-between gap-2">
            <span className="text-sm">
              <span className="font-bold text-slate-700" dir="ltr">{i.code}</span>
            </span>
            <select
              value={value}
              disabled={loadingCode === i.code}
              onChange={(e) => setFrequency(i.code, e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs outline-none focus:border-cyan-600"
            >
              {Object.entries(FREQ_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        );
      })}
      <p className="text-[11px] leading-5 text-slate-400">
        برای فرم‌های هفتگی/دوهفته‌یکبار، زمان‌بند سرور در موعد مقرر فرم را ارسال می‌کند
        {faNum("")}؛ فرم «هر جلسه» را شما پایان جلسه فعال می‌کنید.
      </p>
    </div>
  );
}
