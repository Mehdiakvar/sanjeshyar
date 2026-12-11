/**
 * فرم پذیرش و ارزیابی اولیه (Intake & Assessment) — ساختار داده و اعتبارسنجی
 * منطق پرچم قرمز (Red Flag): هم‌ساخت با پروتکل غربالگری ریسک کلمبیا (C-SSRS)
 *   - ریسک کلی «بالا» → پرچم قرمز
 *   - افکار خودکشی فعال با برنامه یا با برنامه و ابزار → پرچم قرمز (حتی اگر ریسک کلی دستی «بالا» نشده باشد)
 *   - فکر فعال آسیب به دیگران → پرچم قرمز
 * اصل ایمنی: مانند هشدارهای safety موتور هشدار، پرچم قرمز ناشی از غربالگری غیرقابل تعطیل است.
 */

import {
  MSE_SECTIONS,
  SI_LEVELS,
  HI_LEVELS,
  NSSI_STATUS,
  RISK_OVERALL_LEVELS,
  SUBSTANCE_CATEGORIES,
  SUBSTANCE_STATUS_OPTIONS,
} from "./clinical-data";
import { findDxByCode } from "./diagnoses-data";

export const INTAKE_VERSION = 1;

const SI_VALUES = SI_LEVELS.map((x) => x.value);
const HI_VALUES = HI_LEVELS.map((x) => x.value);
const NSSI_VALUES = NSSI_STATUS.map((x) => x.value);
const OVERALL_VALUES = RISK_OVERALL_LEVELS.map((x) => x.value);
const SUBSTANCE_KEYS = SUBSTANCE_CATEGORIES.map((x) => x.key);
const SUBSTANCE_STATUS_VALUES = SUBSTANCE_STATUS_OPTIONS.map((x) => x.value);

const MSE_SECTION_KEYS = MSE_SECTIONS.map((s) => s.key);
const MSE_OPTION_VALUES = new Set(MSE_SECTIONS.flatMap((s) => s.options.map((o) => o.value)));

/** سقف طول متن آزاد برای جلوگیری از سوءاستفاده */
const TEXT_CAP = 8000;
const SHORT_CAP = 300;

export type SubstanceUse = {
  status: string; // never/past/occasional/regular/dependent
  frequency: string; // متنی مثل «روزانه»، «۳ بار در هفته»
  lastUse: string; // آخرین مصرف (متن/تاریخ شمسی)
  note: string;
};

export type IntakeRisk = {
  siLevel: string; // none/passive/active/active_plan/active_plan_means
  siDetail: string;
  attemptsCount: string; // تعداد اقدامات قبلی (متن عددی فارسی یا لاتین)
  attemptsMethods: string; // روش‌ها
  attemptsLastDate: string; // تاریخ آخرین اقدام (شمسی)
  hiLevel: string;
  hiDetail: string;
  nssi: string; // none/past/recent
  nssiDetail: string;
  protective: string; // عوامل حفاظتی
  overall: string; // low/moderate/high
  safetyPlan: string; // طرح ایمنی
};

export type IntakeHpi = {
  onset: string; // شروع و محرک
  duration: string; // مدت
  severity: string; // خفیف/متوسط/شدید + شرح
  course: string; // سیر (بدتر/بهتر/نوسانی)
  aggravating: string; // عوامل تشدیدکننده
  relieving: string; // عوامل کاهنده
  impactWork: string; // تأثیر بر شغل
  impactAcademic: string; // تأثیر بر تحصیل
  impactInterpersonal: string; // تأثیر بر روابط
  notes: string;
};

export type IntakeHistory = {
  hospitalizations: string; // سابقه بستری روان‌پزشکی
  priorTherapy: string; // روان‌درمانی/مشاوره قبلی
  priorMeds: string; // داروهای روان‌پزشکی قبلی
  trauma: string; // تروما/آزار/طرد
  familyHistory: string; // سابقه خانوادگی
};

export type IntakeMedical = {
  chronicIllness: string;
  currentMeds: string;
  allergies: string;
  notes: string;
};

export type IntakeDx = {
  primaryCode: string | null; // DSM-5-TR (ICD-10-CM)
  primaryLabel: string;
  primaryIcd11: string;
  ruleOutCode: string | null;
  ruleOutLabel: string;
  ruleOutIcd11: string;
  provisional: boolean; // تشخیص پیش‌رو (Provisional)
  notes: string;
};

export type IntakeData = {
  version: number;
  cc: string; // شکایت اصلی (Chief Complaint)
  hpi: IntakeHpi;
  risk: IntakeRisk;
  mse: Record<string, string[]>;
  mseNotes: string;
  psychHistory: IntakeHistory;
  medicalHistory: IntakeMedical;
  substances: Record<string, SubstanceUse>;
  dx: IntakeDx;
};

export function emptyIntake(): IntakeData {
  return {
    version: INTAKE_VERSION,
    cc: "",
    hpi: {
      onset: "",
      duration: "",
      severity: "",
      course: "",
      aggravating: "",
      relieving: "",
      impactWork: "",
      impactAcademic: "",
      impactInterpersonal: "",
      notes: "",
    },
    risk: {
      siLevel: "none",
      siDetail: "",
      attemptsCount: "",
      attemptsMethods: "",
      attemptsLastDate: "",
      hiLevel: "none",
      hiDetail: "",
      nssi: "none",
      nssiDetail: "",
      protective: "",
      overall: "low",
      safetyPlan: "",
    },
    mse: {},
    mseNotes: "",
    psychHistory: {
      hospitalizations: "",
      priorTherapy: "",
      priorMeds: "",
      trauma: "",
      familyHistory: "",
    },
    medicalHistory: {
      chronicIllness: "",
      currentMeds: "",
      allergies: "",
      notes: "",
    },
    substances: {},
    dx: {
      primaryCode: null,
      primaryLabel: "",
      primaryIcd11: "",
      ruleOutCode: null,
      ruleOutLabel: "",
      ruleOutIcd11: "",
      provisional: true,
      notes: "",
    },
  };
}

// ─── اعتبارسنجی و نرمال‌سازی ────────────────────────────────────────────────

function str(v: unknown, cap = TEXT_CAP): string {
  if (typeof v !== "string") return "";
  return v.trim().slice(0, cap);
}

function pick(v: unknown, allowed: string[], fallback: string): string {
  return typeof v === "string" && allowed.includes(v) ? v : fallback;
}

function cleanMse(raw: unknown): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (typeof raw !== "object" || raw === null) return out;
  const obj = raw as Record<string, unknown>;
  for (const key of MSE_SECTION_KEYS) {
    const val = obj[key];
    if (!Array.isArray(val)) continue;
    const vals = val
      .filter((x): x is string => typeof x === "string" && MSE_OPTION_VALUES.has(x))
      .slice(0, 30);
    if (vals.length > 0) out[key] = vals;
  }
  return out;
}

function cleanSubstances(raw: unknown): Record<string, SubstanceUse> {
  const out: Record<string, SubstanceUse> = {};
  if (typeof raw !== "object" || raw === null) return out;
  const obj = raw as Record<string, unknown>;
  for (const key of SUBSTANCE_KEYS) {
    const val = obj[key];
    if (typeof val !== "object" || val === null) continue;
    const s = val as Record<string, unknown>;
    const status = pick(s.status, SUBSTANCE_STATUS_VALUES, "never");
    if (status === "never") continue; // فقط مواد با وضعیت غیر از «هرگز» ذخیره می‌شود
    out[key] = {
      status,
      frequency: str(s.frequency, SHORT_CAP),
      lastUse: str(s.lastUse, SHORT_CAP),
      note: str(s.note, TEXT_CAP),
    };
  }
  return out;
}

function cleanDx(raw: unknown): IntakeDx {
  const empty = emptyIntake().dx;
  if (typeof raw !== "object" || raw === null) return { ...empty };
  const d = raw as Record<string, unknown>;
  const primaryCode = typeof d.primaryCode === "string" ? findDxByCode(d.primaryCode) : null;
  const ruleOutCode = typeof d.ruleOutCode === "string" ? findDxByCode(d.ruleOutCode) : null;
  return {
    primaryCode: primaryCode?.code ?? null,
    primaryLabel: primaryCode?.fa ?? str(d.primaryLabel, SHORT_CAP),
    primaryIcd11: primaryCode?.icd11 ?? "",
    ruleOutCode: ruleOutCode?.code ?? null,
    ruleOutLabel: ruleOutCode?.fa ?? str(d.ruleOutLabel, SHORT_CAP),
    ruleOutIcd11: ruleOutCode?.icd11 ?? "",
    provisional: d.provisional !== false,
    notes: str(d.notes),
  };
}

/** نرمال‌سازی کامل ورودی فرم — خروجی همیشه IntakeData معتبر است */
export function normalizeIntake(raw: unknown): IntakeData {
  const base = emptyIntake();
  if (typeof raw !== "object" || raw === null) return base;
  const o = raw as Record<string, unknown>;

  const hpiRaw = (typeof o.hpi === "object" && o.hpi !== null ? o.hpi : {}) as Record<string, unknown>;
  const riskRaw = (typeof o.risk === "object" && o.risk !== null ? o.risk : {}) as Record<string, unknown>;
  const psychRaw = (typeof o.psychHistory === "object" && o.psychHistory !== null ? o.psychHistory : {}) as Record<string, unknown>;
  const medRaw = (typeof o.medicalHistory === "object" && o.medicalHistory !== null ? o.medicalHistory : {}) as Record<string, unknown>;

  return {
    version: INTAKE_VERSION,
    cc: str(o.cc, TEXT_CAP),
    hpi: {
      onset: str(hpiRaw.onset),
      duration: str(hpiRaw.duration, SHORT_CAP),
      severity: str(hpiRaw.severity, SHORT_CAP),
      course: str(hpiRaw.course, SHORT_CAP),
      aggravating: str(hpiRaw.aggravating),
      relieving: str(hpiRaw.relieving),
      impactWork: str(hpiRaw.impactWork),
      impactAcademic: str(hpiRaw.impactAcademic),
      impactInterpersonal: str(hpiRaw.impactInterpersonal),
      notes: str(hpiRaw.notes),
    },
    risk: {
      siLevel: pick(riskRaw.siLevel, SI_VALUES, "none"),
      siDetail: str(riskRaw.siDetail),
      attemptsCount: str(riskRaw.attemptsCount, SHORT_CAP),
      attemptsMethods: str(riskRaw.attemptsMethods),
      attemptsLastDate: str(riskRaw.attemptsLastDate, SHORT_CAP),
      hiLevel: pick(riskRaw.hiLevel, HI_VALUES, "none"),
      hiDetail: str(riskRaw.hiDetail),
      nssi: pick(riskRaw.nssi, NSSI_VALUES, "none"),
      nssiDetail: str(riskRaw.nssiDetail),
      protective: str(riskRaw.protective),
      overall: pick(riskRaw.overall, OVERALL_VALUES, "low"),
      safetyPlan: str(riskRaw.safetyPlan),
    },
    mse: cleanMse(o.mse),
    mseNotes: str(o.mseNotes),
    psychHistory: {
      hospitalizations: str(psychRaw.hospitalizations),
      priorTherapy: str(psychRaw.priorTherapy),
      priorMeds: str(psychRaw.priorMeds),
      trauma: str(psychRaw.trauma),
      familyHistory: str(psychRaw.familyHistory),
    },
    medicalHistory: {
      chronicIllness: str(medRaw.chronicIllness),
      currentMeds: str(medRaw.currentMeds),
      allergies: str(medRaw.allergies, SHORT_CAP),
      notes: str(medRaw.notes),
    },
    substances: cleanSubstances(o.substances),
    dx: cleanDx(o.dx),
  };
}

// ─── منطق پرچم قرمز ────────────────────────────────────────────────────────

/** آیا غربالگری ریسک، وضعیت پرخطر می‌سازد؟ (غیرقابل دورزدن — مثل هشدار ایمنی) */
export function deriveRedFlag(data: IntakeData): { flag: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (data.risk.overall === "high") {
    reasons.push("ارزیابی کلی ریسک: بالا");
  }
  if (data.risk.siLevel === "active_plan") {
    reasons.push("افکار خودکشی فعال با برنامه");
  } else if (data.risk.siLevel === "active_plan_means") {
    reasons.push("افکار خودکشی فعال با برنامه و دسترسی به ابزار");
  }
  if (data.risk.hiLevel === "active") {
    reasons.push("افکار فعال آسیب به دیگران");
  }
  return { flag: reasons.length > 0, reasons };
}

/** آیا داده فرم پذیرش به‌قدر کافی پر شده که ذخیره معنا داشته باشد؟ */
export function isIntakeMeaningful(data: IntakeData): boolean {
  if (data.cc.trim()) return true;
  if (Object.keys(data.mse).length > 0) return true;
  if (Object.keys(data.substances).length > 0) return true;
  if (data.dx.primaryCode) return true;
  const r = data.risk;
  if (r.siLevel !== "none" || r.hiLevel !== "none" || r.nssi !== "none" || r.attemptsCount.trim()) return true;
  const h = data.hpi;
  if (h.onset.trim() || h.severity.trim() || h.impactWork.trim() || h.impactInterpersonal.trim()) return true;
  const p = data.psychHistory;
  if (p.hospitalizations.trim() || p.priorTherapy.trim() || p.trauma.trim()) return true;
  const m = data.medicalHistory;
  if (m.chronicIllness.trim() || m.currentMeds.trim()) return true;
  return false;
}
