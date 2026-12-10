"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Printer, RefreshCcw } from "lucide-react";

/** نوار ابزار گزارش: چاپ مرورگر، دانلود PDF از API، تغییر نوع/ناشناس‌سازی */
export default function ReportToolbar({
  clientId,
  type,
  anon,
  pseudonym,
}: {
  clientId: string;
  type: "supervision" | "client";
  anon: boolean;
  pseudonym: string;
}) {
  const router = useRouter();
  const [pdfState, setPdfState] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function downloadPdf() {
    setPdfState("loading");
    setError(null);
    try {
      const res = await fetch(
        `/api/clients/${clientId}/report?type=${type}&anon=${anon ? 1 : 0}&format=pdf`
      );
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "تولید PDF ناموفق بود؛ از دکمه چاپ مرورگر استفاده کنید.");
        setPdfState("error");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sanjeshyar-report-${pseudonym}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setPdfState("idle");
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
      setPdfState("error");
    }
  }

  const goto = (nextType: string, nextAnon: boolean) =>
    router.push(`/clients/${clientId}/report?type=${nextType}&anon=${nextAnon ? 1 : 0}`);

  return (
    <div className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-[820px] flex-wrap items-center gap-2">
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-cyan-800"
        >
          <Printer size={15} />
          چاپ / ذخیره PDF مرورگر
        </button>
        <button
          onClick={downloadPdf}
          disabled={pdfState === "loading"}
          className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-700 px-4 py-2 text-sm font-bold text-cyan-800 transition hover:bg-cyan-50 disabled:opacity-40"
        >
          <Download size={15} />
          {pdfState === "loading" ? "در حال تولید…" : "دریافت فایل PDF"}
        </button>

        <span className="mx-1 h-6 w-px bg-slate-200" />

        <button
          onClick={() => goto(type === "client" ? "supervision" : "client", anon)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-50"
        >
          <RefreshCcw size={14} />
          {type === "client" ? "نسخه سوپرویژن/ارجاع" : "نسخه قابل‌اشتراک با مراجع"}
        </button>
        <button
          onClick={() => goto(type, !anon)}
          className={`rounded-xl border px-3 py-2 text-sm font-bold transition ${
            anon
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              : "border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          {anon ? "ناشناس‌شده ✓" : "ناشناس‌سازی"}
        </button>

        {error && <span className="text-xs font-bold text-red-600">{error}</span>}
      </div>
    </div>
  );
}
