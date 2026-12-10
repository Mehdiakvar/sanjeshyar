/**
 * موتور نمره‌گذاری — بخش ۶.۱ PRD
 * قوانین پیکربندی‌پذیر و نسخه‌دار (نه هاردکد)؛ در فیلدهای JSON موجودیت Instrument
 * نگهداری می‌شوند تا بین نسخه فارسی و اصلی قابل تفکیک باشند.
 */

export type LikertOptions = { type: "likert"; labels: string[]; values: number[] };
export type RangeOptions = {
  type: "range";
  min: number;
  max: number;
  lowLabel: string;
  highLabel: string;
};
export type ItemOptions = LikertOptions | RangeOptions;

export type ScoringRule = {
  method: "sum";
  min: number;
  max: number;
  reverse: number[]; // شماره آیتم‌هایی که معکوس نمره‌گذاری می‌شوند
  reverseMax: number; // بیشینه مقدار آیتم معکوس‌شده
};

export type BandColor = "emerald" | "sky" | "amber" | "orange" | "red" | "rose" | "slate";

export type Band = {
  min: number;
  max: number;
  key: string;
  label: string;
  color: BandColor;
};

export type Thresholds = {
  /** مقیاس علامتی: افزایش به این اندازه نسبت به نوبت قبل → هشدار بدتر شدن (اگر RCI موجود نباشد) */
  deterioration?: number;
  /** کاهش به این اندازه = بهبود معنادار (اگر RCI موجود نباشد) */
  improvement?: number;
  /** زیر این نمره = آماده ختم درمان */
  dischargeBelow?: number;
  /** مقیاس اتحاد: افت به این اندازه → ریسک ترک درمان */
  dropoutDrop?: number;
  /** مقیاس اتحاد: زیر این نمره → ریسک ترک درمان */
  dropoutBelow?: number;
};

/** پارامترهای RCI per-instrument — بخش ۶.۲ PRD (انحراف معیار و پایایی؛ قابل‌تنظیم) */
export type RciParams = {
  /** انحراف معیار نمرات در جامعه مرجع */
  sd: number;
  /** پایایی آزمون (مثلاً بازآزمایی) بین ۰ و ۱ */
  reliability: number;
};

export type InterpretationRule = {
  bands: Band[];
  thresholds: Thresholds;
  /** پارامترهای شاخص تغییر قابل‌اعتماد — اگر نباشد، هشدارها به آستانه ساده برمی‌گردند */
  rci?: RciParams;
};

/** تنظیمات هشدار درمانگر — قوانین پیکربندی‌پذیر فاز ۱ (۶.۳) */
export type AlertSettings = {
  /** قطع معناداری RCI؛ پیش‌فرض ۱.۹۶ (Jacobson & Truax) */
  rciCutoff?: number;
  /** تعداد نوبت بدون پیشرفت برای هشدار «گیر کردن درمان»؛ پیش‌فرض ۵ */
  noProgressSessions?: number;
  /** افت سنجه اتحاد/رضایت که ریسک ترک درمان را فعال می‌کند؛ پیش‌فرض ۵ */
  dropoutDrop?: number;
  /** انواع هشدار غیرفعال‌شده توسط درمانگر (safety هرگز قابل غیرفعال‌شدن نیست) */
  disabledTypes?: string[];
};

export const DEFAULT_ALERT_SETTINGS: Required<Pick<AlertSettings, "rciCutoff" | "noProgressSessions" | "dropoutDrop">> = {
  rciCutoff: 1.96,
  noProgressSessions: 5,
  dropoutDrop: 5,
};

/** اعتبارسنجی و ادغام تنظیمات درمانگر روی پیش‌فرض‌ها؛ نوع safety قابل غیرفعال‌شدن نیست */
export function parseAlertSettings(raw: unknown): Required<Pick<AlertSettings, "rciCutoff" | "noProgressSessions" | "dropoutDrop">> & { disabledTypes: string[] } {
  const s = (raw ?? {}) as AlertSettings;
  const clampNum = (v: unknown, min: number, max: number, def: number) =>
    typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
  return {
    rciCutoff: clampNum(s.rciCutoff, 1, 3, DEFAULT_ALERT_SETTINGS.rciCutoff),
    noProgressSessions: Math.round(clampNum(s.noProgressSessions, 2, 20, DEFAULT_ALERT_SETTINGS.noProgressSessions)),
    dropoutDrop: clampNum(s.dropoutDrop, 1, 20, DEFAULT_ALERT_SETTINGS.dropoutDrop),
    disabledTypes: Array.isArray(s.disabledTypes)
      ? s.disabledTypes.filter((x) => typeof x === "string" && x !== "safety" && ["deterioration", "no_progress", "dropout_risk"].includes(x))
      : [],
  };
}

export function parseScoringRule(rule: unknown): ScoringRule {
  const r = rule as ScoringRule;
  if (!r || r.method !== "sum" || typeof r.min !== "number" || typeof r.max !== "number") {
    throw new Error("قانون نمره‌گذاری نامعتبر");
  }
  return {
    method: "sum",
    min: r.min,
    max: r.max,
    reverse: Array.isArray(r.reverse) ? r.reverse : [],
    reverseMax: typeof r.reverseMax === "number" ? r.reverseMax : 3,
  };
}

export function parseInterpretationRule(rule: unknown): InterpretationRule | null {
  const r = rule as InterpretationRule;
  if (!r || !Array.isArray(r.bands)) return null;
  const rci =
    r.rci && typeof r.rci.sd === "number" && r.rci.sd > 0 &&
    typeof r.rci.reliability === "number" && r.rci.reliability > 0 && r.rci.reliability < 1
      ? { sd: r.rci.sd, reliability: r.rci.reliability }
      : undefined;
  return { bands: r.bands, thresholds: r.thresholds ?? {}, rci };
}

export type ScoredItem = { order: number; reverseScored: boolean };

/**
 * جمع ساده با پشتیبانی از آیتم‌های معکوس؛ ورودی: پاسخ‌ها به تفکیک شماره آیتم
 */
export function computeRawScore(
  items: ScoredItem[],
  valuesByOrder: Map<number, number>,
  rule: ScoringRule
): { raw: number; missing: number[] } {
  let raw = 0;
  const missing: number[] = [];
  for (const item of items) {
    const v = valuesByOrder.get(item.order);
    if (v === undefined) {
      missing.push(item.order);
      continue;
    }
    raw += item.reverseScored ? rule.reverseMax - v : v;
  }
  return { raw, missing };
}

/** باند شدت بر اساس نقاط برش پیکربندی‌شده */
export function getBand(raw: number, rule: InterpretationRule | null): Band | null {
  if (!rule) return null;
  return rule.bands.find((b) => raw >= b.min && raw <= b.max) ?? null;
}

/** تغییر نسبت به نوبت قبل */
export function computeChange(current: number, previous: number | null): number | null {
  if (previous === null) return null;
  return current - previous;
}

/**
 * شاخص تغییر قابل‌اعتماد (RCI) — بخش ۶.۲ PRD
 * RCI = (نمره فعلی − نوبت قبل) / SE_diff
 * SE = SD × √(1 − r) ، SE_diff = √(2 × SE²)
 * تغییر «قابل‌اعتماد» = |RCI| ≥ قطع معناداری (پیش‌فرض ۱.۹۶)
 * اگر پارامترها برای مقیاس تعریف نشده باشند → null و هشدارها به آستانه ساده برمی‌گردند.
 */
export function computeRci(
  current: number,
  previous: number | null,
  params: RciParams | undefined,
  cutoff: number = 1.96
): { rci: number | null; reliable: boolean } {
  if (previous === null) return { rci: null, reliable: false };
  if (!params || params.sd <= 0 || params.reliability <= 0 || params.reliability >= 1) {
    return { rci: null, reliable: false };
  }
  const se = params.sd * Math.sqrt(1 - params.reliability);
  const seDiff = Math.sqrt(2) * se;
  if (seDiff === 0) return { rci: null, reliable: false };
  const rci = (current - previous) / seDiff;
  return { rci, reliable: Math.abs(rci) >= cutoff };
}

/** قالب‌بندی عدد اعشاری فارسی (مثلاً RCI = ۲٫۰۶) */
export function faFloat(x: number, digits = 2): string {
  const FA = "۰۱۲۳۴۵۶۷۸۹";
  return x
    .toFixed(digits)
    .replace(/[0-9]/g, (d) => FA[Number(d)])
    .replace(".", "٫");
}
