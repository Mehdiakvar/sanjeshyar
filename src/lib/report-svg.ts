/**
 * نمودار خطی SVG سمت سرور — برای گزارش چاپی/PDF (بدون جاوااسکریپت کلاینت)
 * RTL و فارسی؛ محور زمان شمسی.
 */

const BAND_COLORS: Record<string, string> = {
  emerald: "#a7f3d0",
  sky: "#bae6fd",
  amber: "#fde68a",
  orange: "#fed7aa",
  red: "#fecaca",
  rose: "#fecdd3",
  slate: "#e2e8f0",
};

export type ChartPoint = { dateJ: string; raw: number };
export type ChartBand = { min: number; max: number; label: string; color: string };

export function trendChartSvg(input: {
  points: ChartPoint[];
  bands: ChartBand[];
  direction: string; // lower_better | higher_better
  width?: number;
  height?: number;
}): string {
  const W = input.width ?? 640;
  const H = input.height ?? 240;
  const padTop = 18;
  const padBottom = 34;
  const padStart = 14; // راست (RTL)
  const padEnd = 46; // چپ — فضای برچسب نمره
  const n = input.points.length;
  if (n === 0) return "";

  const yMaxRaw = Math.max(...input.bands.map((b) => b.max), ...input.points.map((p) => p.raw));
  const yMinRaw = Math.min(...input.bands.map((b) => b.min), ...input.points.map((p) => p.raw), 0);
  const span = Math.max(1, yMaxRaw - yMinRaw);
  const plotW = W - padStart - padEnd;
  const plotH = H - padTop - padBottom;

  const x = (i: number) => W - padStart - (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => padTop + plotH - ((v - yMinRaw) / span) * plotH;

  const parts: string[] = [];
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="#ffffff" stroke="#e2e8f0"/>`);

  // باندهای شدت (نوارهای افقی)
  for (const b of input.bands) {
    const y1 = y(Math.min(b.max, yMaxRaw));
    const y2 = y(Math.max(b.min, yMinRaw));
    const h = Math.max(2, y1 - y2);
    parts.push(
      `<rect x="${padStart}" y="${y2}" width="${plotW}" height="${h}" fill="${BAND_COLORS[b.color] ?? "#e2e8f0"}" opacity="0.5"/>`
    );
    parts.push(
      `<text x="${padStart + 4}" y="${y2 + 11}" font-size="9" fill="#475569" direction="rtl">${escapeXml(b.label)}</text>`
    );
  }

  // خط نمره + نقاط
  if (n > 1) {
    const d = input.points.map((p, i) => `${i === 0 ? "M" : "L"} ${x(i).toFixed(1)} ${y(p.raw).toFixed(1)}`).join(" ");
    parts.push(`<path d="${d}" fill="none" stroke="#0e7490" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`);
  }
  input.points.forEach((p, i) => {
    parts.push(`<circle cx="${x(i).toFixed(1)}" cy="${y(p.raw).toFixed(1)}" r="4.5" fill="#0e7490" stroke="#ffffff" stroke-width="1.5"/>`);
    parts.push(
      `<text x="${x(i).toFixed(1)}" y="${(y(p.raw) - 9).toFixed(1)}" font-size="11" font-weight="bold" fill="#0f172a" text-anchor="middle">${escapeXml(String(p.raw))}</text>`
    );
  });

  // برچسب تاریخ شمسی
  input.points.forEach((p, i) => {
    const anchor = i === 0 ? "start" : i === n - 1 ? "end" : "middle";
    parts.push(
      `<text x="${x(i).toFixed(1)}" y="${H - 10}" font-size="9" fill="#64748b" text-anchor="${anchor}" direction="rtl">${escapeXml(p.dateJ)}</text>`
    );
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" direction="rtl">${parts.join("")}</svg>`;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
