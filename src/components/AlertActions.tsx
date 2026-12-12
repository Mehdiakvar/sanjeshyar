"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TrendingUp } from "lucide-react";

/**
 * دکمه‌های رسیدگی به هشدار (۶.۴: تا رسیدگی باز می‌ماند)
 * showHint: میکرومتن راهنمای تفاوت «رسیدگی» و «بستن» (بهبود UX بدون تغییر رفتار)
 * trendHref: پیوند مستقیم به نمودارِ مقیاس عامل هشدار (در پرونده مراجع)
 */
export default function AlertActions({
  alertId,
  status,
  showHint = false,
  trendHref,
}: {
  alertId: string;
  status: string;
  showHint?: boolean;
  trendHref?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function act(path: string) {
    setLoading(true);
    try {
      await fetch(`/api/alerts/${alertId}/${path}`, { method: "POST" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  if (status === "resolved") return null;

  const acknowledged = status === "acknowledged";

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {status === "open" && (
          <button
            onClick={() => act("acknowledge")}
            disabled={loading}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-slate-700 disabled:opacity-40"
          >
            رسیدگی شد
          </button>
        )}
        <button
          onClick={() => act("resolve")}
          disabled={loading}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
        >
          بستن هشدار
        </button>
        {trendHref && (
          <a
            href={trendHref}
            className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-xs font-bold text-cyan-700 transition hover:bg-cyan-100"
          >
            <TrendingUp className="h-3.5 w-3.5" />
            مشاهدهٔ روند
          </a>
        )}
      </div>
      {showHint && !acknowledged && (
        <p className="text-[10px] leading-4 text-slate-400">
          «رسیدگی شد» = مشاهده را تأیید می‌کنید و هشدار باز می‌ماند؛ «بستن» = موضوع حل شده است.
        </p>
      )}
    </div>
  );
}
