"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** دکمه‌های رسیدگی به هشدار (۶.۴: تا رسیدگی باز می‌ماند) */
export default function AlertActions({ alertId, status }: { alertId: string; status: string }) {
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

  return (
    <div className="flex flex-wrap gap-2">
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
    </div>
  );
}
