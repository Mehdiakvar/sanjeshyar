"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { faNum } from "@/lib/fa";

const LINKS = [
  { href: "/caseload", label: "مراجعان" },
  { href: "/alerts", label: "هشدارها", badge: true },
  { href: "/instruments", label: "کتابخانه آزمون‌ها" },
  { href: "/audit", label: "رخدادها" },
  { href: "/settings", label: "تنظیمات" },
];

export default function Nav({
  name,
  specialty,
  alertCount,
  devSms,
}: {
  name: string;
  specialty: string;
  alertCount: number;
  devSms: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Link href="/caseload" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-700 text-lg font-black text-white">
            س
          </span>
          <span className="hidden text-lg font-black text-slate-900 sm:block">سنجش‌یار</span>
        </Link>

        <nav className="flex flex-1 items-center gap-1 overflow-x-auto">
          {LINKS.map((l) => {
            const active = pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  active ? "bg-cyan-700 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {l.label}
                {l.badge && alertCount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                      active ? "bg-white text-cyan-800" : "bg-red-100 text-red-700"
                    }`}
                  >
                    {faNum(alertCount)}
                  </span>
                )}
              </Link>
            );
          })}
          {devSms && (
            <Link
              href="/dev/sms"
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                pathname.startsWith("/dev/sms")
                  ? "bg-amber-500 text-white"
                  : "text-amber-700 hover:bg-amber-50"
              }`}
              title="صندوق پیامک محیط توسعه"
            >
              صندوق پیامک
            </Link>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <div className="hidden text-end sm:block">
            <div className="text-sm font-bold text-slate-800">{name}</div>
            <div className="text-xs text-slate-500">{specialty}</div>
          </div>
          <button
            onClick={logout}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-100"
          >
            خروج
          </button>
        </div>
      </div>
    </header>
  );
}
