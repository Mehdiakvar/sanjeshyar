"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { jDate, jDateShort } from "@/lib/jalali";
import { BAND_STYLES } from "@/lib/bands";
import { faNum } from "@/lib/fa";
import type { BandColor } from "@/lib/scoring";

type Pt = { dateISO: string; raw: number; band: { key: string; label: string; color: string } | null };

type TooltipDatum = { full: string; raw: number; bandLabel: string | null };

function tooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: TooltipDatum }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0]?.payload;
  if (!p) return null;
  return (
    <div dir="rtl" className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-bold text-slate-700">{p.full}</p>
      <p className="mt-1 text-slate-600">
        نمره: <span className="font-black text-cyan-700">{faNum(p.raw)}</span>
        {p.bandLabel ? ` — ${p.bandLabel}` : ""}
      </p>
    </div>
  );
}

/** نمودار روند نمرات با نوارهای پس‌زمینه باند شدت (۷.۱) */
export default function TrendChart({
  points,
  bands,
  yMax,
  direction,
}: {
  points: Pt[];
  bands: { min: number; max: number; label: string; color: string }[];
  yMax: number;
  direction: string;
}) {
  const data = points.map((p) => ({
    x: jDateShort(new Date(p.dateISO)),
    raw: p.raw,
    full: jDate(new Date(p.dateISO)),
    bandLabel: p.band?.label ?? null,
  }));

  return (
    <div>
      <div dir="ltr" className="w-full">
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={data} margin={{ top: 8, right: 10, bottom: 0, left: -22 }}>
            {bands.map((b) => (
              <ReferenceArea
                key={b.label}
                y1={b.min}
                y2={Math.min(b.max + 0.9, yMax)}
                fill={BAND_STYLES[b.color as BandColor]?.fill}
                fillOpacity={0.75}
                stroke="none"
              />
            ))}
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="x" tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={{ stroke: "#cbd5e1" }} />
            <YAxis
              domain={[0, yMax]}
              tick={{ fontSize: 11, fill: "#64748b" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => faNum(v)}
            />
            <Tooltip content={tooltip} />
            <Line
              type="monotone"
              dataKey="raw"
              stroke="#0e7490"
              strokeWidth={2.5}
              dot={{ r: 4, strokeWidth: 2, stroke: "#fff", fill: "#0e7490" }}
              activeDot={{ r: 6 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div dir="rtl" className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
        {bands.map((b) => (
          <span key={b.label} className="inline-flex items-center gap-1.5">
            <span
              className="h-3 w-4 rounded-sm"
              style={{ backgroundColor: BAND_STYLES[b.color as BandColor]?.fill, border: "1px solid rgba(100,116,139,.2)" }}
            />
            {b.label} ({faNum(b.min)}–{faNum(b.max)})
          </span>
        ))}
        <span className="text-slate-400">
          {direction === "lower_better" ? "نمره کمتر = وضعیت بهتر" : "نمره بیشتر = وضعیت بهتر"}
        </span>
      </div>
    </div>
  );
}
