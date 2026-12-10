"use client";

import { isJalaliValid, todayJalali } from "@/lib/jalali";
import { faNum } from "@/lib/fa";

const MONTHS = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
];

export type JalaliParts = { jy: number; jm: number; jd: number };

/** انتخاب‌گر تاریخ شمسی با سه منوی سال/ماه/روز */
export default function JalaliDateInput({
  value,
  onChange,
  optional = false,
}: {
  value: JalaliParts | null;
  onChange: (v: JalaliParts | null) => void;
  optional?: boolean;
}) {
  const today = todayJalali();
  const v = value ?? today;

  const years = Array.from({ length: 101 }, (_, i) => today.jy - i); // از امسال تا ۱۰۰ سال قبل
  const daysInMonth = (jm: number) =>
    jm <= 6 ? 31 : jm <= 11 ? 30 : isJalaliValid(v.jy, 12, 30) ? 30 : 29;
  const days = Array.from({ length: daysInMonth(v.jm) }, (_, i) => i + 1);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        dir="rtl"
        value={v.jy}
        onChange={(e) => onChange({ ...v, jy: Number(e.target.value) })}
        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-cyan-600"
      >
        {years.map((y) => (
          <option key={y} value={y}>
            {faNum(y, 4)}
          </option>
        ))}
      </select>
      <select
        dir="rtl"
        value={v.jm}
        onChange={(e) => onChange({ ...v, jm: Number(e.target.value) })}
        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-cyan-600"
      >
        {MONTHS.map((m, i) => (
          <option key={m} value={i + 1}>
            {m}
          </option>
        ))}
      </select>
      <select
        dir="rtl"
        value={v.jd}
        onChange={(e) => onChange({ ...v, jd: Number(e.target.value) })}
        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-cyan-600"
      >
        {days.map((d) => (
          <option key={d} value={d}>
            {faNum(d)}
          </option>
        ))}
      </select>
      {optional && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-500 hover:bg-slate-50"
        >
          پاک‌کردن
        </button>
      )}
    </div>
  );
}

/** مقدار ورودی را به رشته فارسی «۱۴۰۵/۰۹/۲۰» تبدیل می‌کند */
export function formatJalaliParts(p: JalaliParts): string {
  return `${faNum(p.jy, 4)}/${faNum(p.jm)}/${faNum(p.jd)}`;
}
