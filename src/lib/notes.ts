/**
 * یادداشت‌های جلسه (Progress Notes) — ساختار داده شش قالب استاندارد
 *  - SOAP (Subjective / Objective / Assessment / Plan) — Weed, 1968؛ استاندارد بالینی
 *  - DAP (Data / Assessment / Plan)
 *  - CBT — قالب جلسه CBT: دستور کار، بررسی تکلیف، ثبت AF (NATs)، بازسازی شناختی (Beck)
 *  - SCHEMA — طرحواره‌درمانی یانگ: طرحواره‌ها، مدها، دسترس‌پذیری بزرگسال سالم، تکنیک‌ها
 *  - PSYCHODYNAMIC — روان‌تحلیلی: محتوای ناهشیار، دفاع‌ها (Vaillant)، انتقال/ضدانتقال، CCRT (Luborsky)
 *  - ACT — Hexaflex شش‌بعدی (Hayes) با درجه‌بندی ۱ تا ۱۰
 * ضدانتقال صریحاً «محرمانه — مخصوص سوپرویژن» برچسب می‌خورد.
 */

import {
  COGNITIVE_DISTORTIONS,
  DEFENSE_LEVELS,
  SCHEMA_DOMAINS,
  SCHEMA_MODE_GROUPS,
  SCHEMA_TECHNIQUES,
  HEXAFLEX_DIMENSIONS,
  CCRT_WISH_CATEGORIES,
  UNCONSCIOUS_TOPICS,
} from "./clinical-data";

const DISTORTION_VALUES = new Set(COGNITIVE_DISTORTIONS.map((d) => d.value));
const DEFENSE_VALUES = new Set(DEFENSE_LEVELS.flatMap((l) => l.options.map((o) => o.value)));
const SCHEMA_VALUES = new Set(SCHEMA_DOMAINS.flatMap((d) => d.schemas.map((s) => s.value)));
const MODE_VALUES = new Set(SCHEMA_MODE_GROUPS.flatMap((g) => g.modes.map((m) => m.value)));
const TECHNIQUE_VALUES = new Set(SCHEMA_TECHNIQUES.map((t) => t.value));
const HEXAFLEX_VALUES = HEXAFLEX_DIMENSIONS.map((h) => h.value);
const WISH_VALUES = CCRT_WISH_CATEGORIES.map((w) => w.value);
const UNCONSCIOUS_VALUES = UNCONSCIOUS_TOPICS.map((u) => u.value);

const TEXT_CAP = 12000;
const SHORT_CAP = 300;

export type NoteFormat = "soap" | "dap" | "cbt" | "schema" | "psychodynamic" | "act";

export const NOTE_FORMATS: { value: NoteFormat; labelFa: string; en: string; desc: string }[] = [
  {
    value: "soap",
    labelFa: "SOAP — سوآپ",
    en: "SOAP Note",
    desc: "قالب کلاسیک چهاربخشی: گزارش ذهنی مراجع (S)، مشاهده عینی درمانگر (O)، ارزیابی بالینی (A)، طرح درمان (P)",
  },
  {
    value: "dap",
    labelFa: "DAP — دپ",
    en: "DAP Note",
    desc: "قالب سه‌بخشی فشرده: داده‌ها (D)، ارزیابی (A)، طرح (P) — مناسب جلسات کوتاه",
  },
  {
    value: "cbt",
    labelFa: "CBT — شناختی-رفتاری",
    en: "CBT Note",
    desc: "قالب جلسه CBT به سبک بک: دستور کار، بررسی تکلیف، ثبت فکر خودکار (NAT)، خطاهای شناختی، بازسازی شناختی",
  },
  {
    value: "schema",
    labelFa: "طرحواره‌درمانی (Schema)",
    en: "Schema Therapy Note",
    desc: "قالب یانگ: طرحواره‌های فعال (۱۸ گانه)، مدهای غالب، دسترس‌پذیری بزرگسال سالم (۰-۱۰)، تکنیک‌های استفاده‌شده",
  },
  {
    value: "psychodynamic",
    labelFa: "روان‌تحلیلی (Psychodynamic)",
    en: "Psychodynamic Note",
    desc: "محتوای ناهشیار، سازوکارهای دفاعی (سلسله‌مراتب وایلنت)، انتقال، ضدانتقال (محرمانه/سوپرویژن)، CCRT",
  },
  {
    value: "act",
    labelFa: "ACT — پذیرش و تعهد",
    en: "ACT Note",
    desc: "ارزیابی شش فرآیند Hexaflex (۱ تا ۱۰): پذیرش، گسست شناختی، لحظه حال، خودِ ناظر، ارزش‌ها، اقدام متعهدانه",
  },
];

export const NOTE_FORMAT_LABELS: Record<string, string> = Object.fromEntries(
  NOTE_FORMATS.map((f) => [f.value, f.labelFa])
);

// ─── محتوای هر قالب ─────────────────────────────────────────────────────────

export type SoapContent = { s: string; o: string; a: string; p: string; riskNote: string };
export type DapContent = { d: string; a: string; p: string; riskNote: string };

export type CbtHomeworkReview = {
  assignment: string;
  status: "completed" | "partial" | "none";
  reason: string;
};

export type CbtNatRecord = {
  situation: string;
  thought: string; // فکر خودکار (NAT)
  emotion: string;
  intensity: number; // 0-100
  behavior: string;
};

export type CbtRestructuring = {
  thought: string;
  evidenceFor: string;
  evidenceAgainst: string;
  alternative: string; // فکر جایگزین متعادل
  action: string; // اقدام جدید
};

export type CbtContent = {
  agenda: string[]; // دستور کار جلسه
  homeworkReviews: CbtHomeworkReview[];
  nats: CbtNatRecord[];
  distortions: string[];
  restructurings: CbtRestructuring[];
  sessionSummary: string;
  nextHomework: string;
  riskNote: string;
};

export type SchemaContent = {
  schemasActive: string[];
  modesActive: string[];
  healthyAdultAccess: number; // 0-10
  healthyAdultNotes: string;
  techniques: string[];
  imageryNotes: string;
  sessionNotes: string;
  homework: string;
  riskNote: string;
};

export type PsychodynamicContent = {
  unconsciousTopics: string[];
  dreams: string;
  slips: string;
  fantasies: string;
  freeAssociation: string;
  defenses: string[];
  defenseNotes: string;
  transference: string;
  countertransference: string; // محرمانه — سوپرویژن
  ccrtWish: string;
  ccrtWishText: string;
  ccrtResponseOther: string;
  ccrtResponseSelf: string;
  sessionNotes: string;
  riskNote: string;
};

export type ActContent = {
  hexaflex: Record<string, number>; // 1-10 در هر بُعد
  hexaflexNotes: string;
  valuesWork: string;
  barriers: string;
  exercises: string;
  sessionNotes: string;
  homework: string;
  riskNote: string;
};

export type NoteContent =
  | SoapContent
  | DapContent
  | CbtContent
  | SchemaContent
  | PsychodynamicContent
  | ActContent;

// ─── سازنده محتوای خالی ─────────────────────────────────────────────────────

export function emptyContent(format: NoteFormat): NoteContent {
  switch (format) {
    case "soap":
      return { s: "", o: "", a: "", p: "", riskNote: "" };
    case "dap":
      return { d: "", a: "", p: "", riskNote: "" };
    case "cbt":
      return {
        agenda: [],
        homeworkReviews: [],
        nats: [],
        distortions: [],
        restructurings: [],
        sessionSummary: "",
        nextHomework: "",
        riskNote: "",
      };
    case "schema":
      return {
        schemasActive: [],
        modesActive: [],
        healthyAdultAccess: 5,
        healthyAdultNotes: "",
        techniques: [],
        imageryNotes: "",
        sessionNotes: "",
        homework: "",
        riskNote: "",
      };
    case "psychodynamic":
      return {
        unconsciousTopics: [],
        dreams: "",
        slips: "",
        fantasies: "",
        freeAssociation: "",
        defenses: [],
        defenseNotes: "",
        transference: "",
        countertransference: "",
        ccrtWish: "",
        ccrtWishText: "",
        ccrtResponseOther: "",
        ccrtResponseSelf: "",
        sessionNotes: "",
        riskNote: "",
      };
    case "act":
      return {
        hexaflex: {},
        hexaflexNotes: "",
        valuesWork: "",
        barriers: "",
        exercises: "",
        sessionNotes: "",
        homework: "",
        riskNote: "",
      };
  }
}

// ─── اعتبارسنجی ─────────────────────────────────────────────────────────────

function str(v: unknown, cap = TEXT_CAP): string {
  if (typeof v !== "string") return "";
  return v.trim().slice(0, cap);
}

function strList(v: unknown, allowed: Set<string>, cap = 50): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === "string" && allowed.has(x)).slice(0, cap);
}

function num01to10(v: unknown, fallback = 5): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(10, Math.max(0, Math.round(n)));
}

function num0to100(v: unknown, fallback = 0): number {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(100, Math.max(0, Math.round(n)));
}

/** نرمال‌سازی محتوا مطابق قالب — خروجی همیشه معتبر */
export function normalizeContent(format: NoteFormat, raw: unknown): NoteContent {
  if (typeof raw !== "object" || raw === null) return emptyContent(format);
  const o = raw as Record<string, unknown>;

  switch (format) {
    case "soap":
      return {
        s: str(o.s),
        o: str(o.o),
        a: str(o.a),
        p: str(o.p),
        riskNote: str(o.riskNote),
      };
    case "dap":
      return {
        d: str(o.d),
        a: str(o.a),
        p: str(o.p),
        riskNote: str(o.riskNote),
      };
    case "cbt": {
      const hw = Array.isArray(o.homeworkReviews)
        ? o.homeworkReviews.slice(0, 10).map((h) => {
            const r = (typeof h === "object" && h !== null ? h : {}) as Record<string, unknown>;
            return {
              assignment: str(r.assignment, SHORT_CAP),
              status: (r.status === "completed" || r.status === "partial" || r.status === "none"
                ? r.status
                : "none") as CbtHomeworkReview["status"],
              reason: str(r.reason, SHORT_CAP),
            };
          })
        : [];
      const nats = Array.isArray(o.nats)
        ? o.nats.slice(0, 10).map((n) => {
            const r = (typeof n === "object" && n !== null ? n : {}) as Record<string, unknown>;
            return {
              situation: str(r.situation),
              thought: str(r.thought),
              emotion: str(r.emotion, SHORT_CAP),
              intensity: num0to100(r.intensity),
              behavior: str(r.behavior),
            };
          })
        : [];
      const re = Array.isArray(o.restructurings)
        ? o.restructurings.slice(0, 10).map((x) => {
            const r = (typeof x === "object" && x !== null ? x : {}) as Record<string, unknown>;
            return {
              thought: str(r.thought),
              evidenceFor: str(r.evidenceFor),
              evidenceAgainst: str(r.evidenceAgainst),
              alternative: str(r.alternative),
              action: str(r.action),
            };
          })
        : [];
      return {
        agenda: Array.isArray(o.agenda)
          ? o.agenda.map((a) => str(a, SHORT_CAP)).filter(Boolean).slice(0, 10)
          : [],
        homeworkReviews: hw,
        nats,
        distortions: strList(o.distortions, DISTORTION_VALUES),
        restructurings: re,
        sessionSummary: str(o.sessionSummary),
        nextHomework: str(o.nextHomework),
        riskNote: str(o.riskNote),
      };
    }
    case "schema":
      return {
        schemasActive: strList(o.schemasActive, SCHEMA_VALUES),
        modesActive: strList(o.modesActive, MODE_VALUES),
        healthyAdultAccess: num01to10(o.healthyAdultAccess),
        healthyAdultNotes: str(o.healthyAdultNotes),
        techniques: strList(o.techniques, TECHNIQUE_VALUES),
        imageryNotes: str(o.imageryNotes),
        sessionNotes: str(o.sessionNotes),
        homework: str(o.homework),
        riskNote: str(o.riskNote),
      };
    case "psychodynamic":
      return {
        unconsciousTopics: strList(o.unconsciousTopics, new Set(UNCONSCIOUS_VALUES)),
        dreams: str(o.dreams),
        slips: str(o.slips),
        fantasies: str(o.fantasies),
        freeAssociation: str(o.freeAssociation),
        defenses: strList(o.defenses, DEFENSE_VALUES),
        defenseNotes: str(o.defenseNotes),
        transference: str(o.transference),
        countertransference: str(o.countertransference),
        ccrtWish: WISH_VALUES.includes(String(o.ccrtWish)) ? String(o.ccrtWish) : "",
        ccrtWishText: str(o.ccrtWishText, SHORT_CAP),
        ccrtResponseOther: str(o.ccrtResponseOther),
        ccrtResponseSelf: str(o.ccrtResponseSelf),
        sessionNotes: str(o.sessionNotes),
        riskNote: str(o.riskNote),
      };
    case "act": {
      const hx: Record<string, number> = {};
      const rawHx = (typeof o.hexaflex === "object" && o.hexaflex !== null ? o.hexaflex : {}) as Record<string, unknown>;
      for (const dim of HEXAFLEX_VALUES) {
        if (rawHx[dim] !== undefined && rawHx[dim] !== null && rawHx[dim] !== "") {
          hx[dim] = num01to10(rawHx[dim]);
        }
      }
      return {
        hexaflex: hx,
        hexaflexNotes: str(o.hexaflexNotes),
        valuesWork: str(o.valuesWork),
        barriers: str(o.barriers),
        exercises: str(o.exercises),
        sessionNotes: str(o.sessionNotes),
        homework: str(o.homework),
        riskNote: str(o.riskNote),
      };
    }
  }
}

/** خلاصه یک‌خطی یادداشت برای فهرست */
export function noteSummary(format: NoteFormat, content: NoteContent): string {
  const c = content as unknown as Record<string, unknown>;
  switch (format) {
    case "soap": {
      const a = str(c.a, 140);
      return a || str(c.s, 140) || "بدون متن";
    }
    case "dap": {
      const a = str(c.a, 140);
      return a || str(c.d, 140) || "بدون متن";
    }
    case "cbt": {
      const arr = Array.isArray(c.nats) ? (c.nats as CbtNatRecord[]) : [];
      const nat = arr[0]?.thought ? str(arr[0].thought, 80) : "";
      return nat || str(c.sessionSummary, 140) || "بدون متن";
    }
    case "schema": {
      const modes = Array.isArray(c.modesActive) ? (c.modesActive as string[]) : [];
      return modes.length > 0 ? `مدهای فعال: ${modes.length} مورد` : str(c.sessionNotes, 140) || "بدون متن";
    }
    case "psychodynamic": {
      const defenses = Array.isArray(c.defenses) ? (c.defenses as string[]) : [];
      return defenses.length > 0 ? `دفاع‌های ثبت‌شده: ${defenses.length} مورد` : str(c.sessionNotes, 140) || "بدون متن";
    }
    case "act": {
      const hx = (typeof c.hexaflex === "object" && c.hexaflex !== null ? c.hexaflex : {}) as Record<string, number>;
      const dims = Object.keys(hx).length;
      return dims > 0 ? `Hexaflex: ${dims} بُعد ارزیابی‌شده` : str(c.sessionNotes, 140) || "بدون متن";
    }
  }
}

/** آیا یادداشت حاوی نکته پرخطر است؟ (بند ریسک پر شده باشد) */
export function noteRiskFlag(content: NoteContent): boolean {
  const c = content as unknown as Record<string, unknown>;
  return Boolean(str(c.riskNote, TEXT_CAP));
}

/** اعتبار قالب */
export function isValidFormat(v: unknown): v is NoteFormat {
  return typeof v === "string" && NOTE_FORMATS.some((f) => f.value === v);
}
