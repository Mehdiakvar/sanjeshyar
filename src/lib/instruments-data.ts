import type { InterpretationRule, ItemOptions, ScoringRule } from "./scoring";

/**
 * مجموعه مقیاس‌های کتابخانه — مطابق پیشنهاد بخش ۸ PRD
 * توجه: مجوز و اعتباریابی فارسی هر مقیاس پیش از انتشار عملیاتی باید
 * توسط مشاور بالینی/حقوقی تأیید شود (بخش ۹.۴ و ۱۴ PRD).
 * پارامترهای RCI (انحراف معیار/پایایی) از مقادیر متداول مطالعات اعتباریابی
 * به‌عنوان پیش‌فرض موقت ثبت شده‌اند و باید با مرجع معتبر نهایی شوند (بخش ۱۴ گام ۲).
 */

export type SeedInstrument = {
  code: string;
  titleFa: string;
  introFa: string;
  category: string;
  type: string;
  direction: string;
  estMinutes: number;
  licenseStatus: string;
  licenseNotes: string;
  /** false = در کتابخانه قفل می‌ماند (گیت مجوز ۹.۴) و قابل ارسال نیست */
  active?: boolean;
  scoringRule: ScoringRule;
  interpretationRule: InterpretationRule;
  items: {
    order: number;
    textFa: string;
    responseType: string;
    options: ItemOptions;
    reverseScored?: boolean;
    safetyFlag?: boolean;
  }[];
};

const PHQ_OPTIONS: ItemOptions = {
  type: "likert",
  labels: ["اصلاً", "چند روز", "بیش از نیمی از روزها", "تقریباً هر روز"],
  values: [0, 1, 2, 3],
};

const phq9: SeedInstrument = {
  code: "PHQ9",
  titleFa: "پرسشنامه سلامت عمومی بیمار — افسردگی (PHQ-9)",
  introFa: "در طول دو هفته گذشته، چند وقت از مشکلات زیر شما را آزار داده است؟",
  category: "depression",
  type: "routine_scale",
  direction: "lower_better",
  estMinutes: 2,
  licenseStatus: "free",
  licenseNotes:
    "PHQ-9 برای استفاده بالینی آزاد است (مقیاس PHQ شرکت Pfizer). ترجمه فارسی رایج؛ پیش از انتشار عملیاتی، اعتباریابی نسخه فارسی باید با مرجع معتبر تأیید شود (بخش ۹.۴ PRD). پارامترهای RCI ثبت‌شده (SD=۶، پایایی ۰٫۸۴) مقادیر موقت مطالعات اولیه است.",
  scoringRule: { method: "sum", min: 0, max: 27, reverse: [], reverseMax: 3 },
  interpretationRule: {
    bands: [
      { min: 0, max: 4, key: "minimal", label: "حداقل", color: "emerald" },
      { min: 5, max: 9, key: "mild", label: "خفیف", color: "sky" },
      { min: 10, max: 14, key: "moderate", label: "متوسط", color: "amber" },
      { min: 15, max: 19, key: "moderately_severe", label: "متوسط تا شدید", color: "orange" },
      { min: 20, max: 27, key: "severe", label: "شدید", color: "red" },
    ],
    thresholds: { deterioration: 5, improvement: 5, dischargeBelow: 5 },
    rci: { sd: 6.0, reliability: 0.84 },
  },
  items: [
    { order: 1, textFa: "کم‌حوصله‌بودن یا بی‌علاقگی به کارها یا سرگرمی‌ها", responseType: "likert", options: PHQ_OPTIONS },
    { order: 2, textFa: "احساس خلق پایین (افسرده‌بودن)، ناامیدی یا بدبینی", responseType: "likert", options: PHQ_OPTIONS },
    { order: 3, textFa: "مشکل در به‌خواب‌رفتن یا خواب‌ماندن، یا خوابیدن بیش از حد", responseType: "likert", options: PHQ_OPTIONS },
    { order: 4, textFa: "احساس خستگی یا افت انرژی", responseType: "likert", options: PHQ_OPTIONS },
    { order: 5, textFa: "بی‌اشتهایی یا پرخوری", responseType: "likert", options: PHQ_OPTIONS },
    { order: 6, textFa: "نارضایتی از خود، احساس شکست‌خوردن یا شرمندگی", responseType: "likert", options: PHQ_OPTIONS },
    { order: 7, textFa: "مشکل در تمرکزکردن، مثلاً هنگام مطالعه یا تماشای تلویزیون", responseType: "likert", options: PHQ_OPTIONS },
    {
      order: 8,
      textFa: "آهسته‌حرکت‌کردن یا آهسته‌حرف‌زدن به‌طوری که دیگران متوجه شده باشند، یا برعکس، بی‌قراری بیشتر از همیشه",
      responseType: "likert",
      options: PHQ_OPTIONS,
    },
    {
      order: 9,
      textFa: "افکار مبنی بر اینکه بهتر است بمیرم یا به‌نحوی به خودم آسیب بزنم",
      responseType: "likert",
      options: PHQ_OPTIONS,
      safetyFlag: true,
    },
  ],
};

const gad7: SeedInstrument = {
  code: "GAD7",
  titleFa: "مقیاس اضطراب عمومی بیمار (GAD-7)",
  introFa: "در طول دو هفته گذشته، چند وقت از مشکلات زیر شما را آزار داده است؟",
  category: "anxiety",
  type: "routine_scale",
  direction: "lower_better",
  estMinutes: 2,
  licenseStatus: "free",
  licenseNotes:
    "GAD-7 برای استفاده بالینی آزاد است (Spitzer و همکاران). ترجمه فارسی رایج؛ تأیید اعتباریابی نسخه فارسی پیش از انتشار لازم است (بخش ۹.۴ PRD). پارامترهای RCI ثبت‌شده (SD=۵٫۵، پایایی ۰٫۸۳) موقت است.",
  scoringRule: { method: "sum", min: 0, max: 21, reverse: [], reverseMax: 3 },
  interpretationRule: {
    bands: [
      { min: 0, max: 4, key: "minimal", label: "حداقل", color: "emerald" },
      { min: 5, max: 9, key: "mild", label: "خفیف", color: "sky" },
      { min: 10, max: 14, key: "moderate", label: "متوسط", color: "amber" },
      { min: 15, max: 21, key: "severe", label: "شدید", color: "red" },
    ],
    thresholds: { deterioration: 4, improvement: 4, dischargeBelow: 5 },
    rci: { sd: 5.5, reliability: 0.83 },
  },
  items: [
    { order: 1, textFa: "احساس عصبی‌بودن، مضطرب‌بودن یا تنش‌داشتن", responseType: "likert", options: PHQ_OPTIONS },
    { order: 2, textFa: "ناتوانی در متوقف‌کردن یا کنترل‌کردن نگرانی‌ها", responseType: "likert", options: PHQ_OPTIONS },
    { order: 3, textFa: "نگرانی بیش از حد درباره مسائل مختلف", responseType: "likert", options: PHQ_OPTIONS },
    { order: 4, textFa: "مشکل در آرام‌ماندن و قرارنداشتن", responseType: "likert", options: PHQ_OPTIONS },
    { order: 5, textFa: "بی‌قراری‌بودن به‌طوری که سخت بتوانید بی‌حرکت بمانید", responseType: "likert", options: PHQ_OPTIONS },
    { order: 6, textFa: "ترسیدن یا نگران‌شدن آسان از اتفاق‌افتادن چیزهای بد", responseType: "likert", options: PHQ_OPTIONS },
    { order: 7, textFa: "احساس ترس مبهم از اینکه ممکن است اتفاق وحشتناکی بیفتد", responseType: "likert", options: PHQ_OPTIONS },
  ],
};

const SRS_RANGE: ItemOptions = {
  type: "range",
  min: 0,
  max: 10,
  lowLabel: "کاملاً مخالفم",
  highLabel: "کاملاً موافقم",
};

const srs: SeedInstrument = {
  code: "SRS",
  titleFa: "مقیاس ارزیابی جلسه — اتحاد درمانی و رضایت (SRS)",
  introFa:
    "لطفاً به جلسه امروز درمان فکر کنید و میزان موافقت خود را با هر جمله روی گزینه مناسب مشخص کنید.",
  category: "alliance",
  type: "routine_scale",
  direction: "higher_better",
  estMinutes: 1,
  licenseStatus: "free",
  licenseNotes:
    "SRS اثر Johnson، Duncan و Miller؛ برای استفاده بالینی با ذکر منبع آزاد است. نسخه فارسی این سامانه ترجمه کاربردی است و باید پیش از انتشار توسط مشاور بالینی بازبینی و تأیید شود (بخش ۹.۴ PRD).",
  scoringRule: { method: "sum", min: 0, max: 40, reverse: [], reverseMax: 10 },
  interpretationRule: {
    bands: [
      { min: 0, max: 13, key: "critical", label: "بحرانی — نیاز به گفت‌وگوی فوری", color: "red" },
      { min: 14, max: 25, key: "below_par", label: "زیر حد مطلوب", color: "amber" },
      { min: 26, max: 32, key: "acceptable", label: "قابل قبول", color: "sky" },
      { min: 33, max: 40, key: "good", label: "مطلوب", color: "emerald" },
    ],
    thresholds: { dropoutDrop: 5, dropoutBelow: 25 },
  },
  items: [
    { order: 1, textFa: "امروز احساس می‌کردم به درمانگرم وصل هستم و با او احساس امنیت و احترام می‌کنم", responseType: "range", options: SRS_RANGE },
    { order: 2, textFa: "آنچه امروز روی آن کار کردیم، برایم مهم و مرتبط بود", responseType: "range", options: SRS_RANGE },
    { order: 3, textFa: "شیوه و تکنیک کارِ درمانگر برایم مناسب بود", responseType: "range", options: SRS_RANGE },
    { order: 4, textFa: "در مجموع، جلسه امروز برایم خوب و ارزشمند بود", responseType: "range", options: SRS_RANGE },
  ],
};

// ─── فاز ۱: رفاه‌سنجی و آزمون‌های تخصصی ─────────────────────────────

const WHO5_OPTIONS: ItemOptions = {
  type: "likert",
  labels: ["هرگز", "بعضی وقت‌ها", "کمتر از نیمی از وقت‌ها", "بیشتر از نیمی از وقت‌ها", "بیشترِ وقت‌ها", "همهٔ وقت‌ها"],
  values: [0, 1, 2, 3, 4, 5],
};

const who5: SeedInstrument = {
  code: "WHO5",
  titleFa: "شاخص رفاه روانی سازمان جهانی بهداشت (WHO-5)",
  introFa: "در دو هفته گذشته، در چه مقدار از وقت‌ها این احساس را داشته‌اید؟",
  category: "wellbeing",
  type: "routine_scale",
  direction: "higher_better",
  estMinutes: 1,
  licenseStatus: "free",
  licenseNotes:
    "WHO-5 بدون هزینه و آزاد استفاده می‌شود (سازمان جهانی بهداشت). ترجمه فارسی این سامانه کاری است و باید پیش از انتشار با نسخه هنجاریابی‌شده رسمی تطبیق و تأیید شود (۹.۴). پارامترهای RCI (SD=۵، پایایی ۰٫۸۵) موقت است.",
  scoringRule: { method: "sum", min: 0, max: 25, reverse: [], reverseMax: 5 },
  interpretationRule: {
    bands: [
      { min: 0, max: 13, key: "low", label: "پایین — نیازمند پیگیری", color: "red" },
      { min: 14, max: 19, key: "moderate", label: "متوسط", color: "amber" },
      { min: 20, max: 25, key: "good", label: "مطلوب", color: "emerald" },
    ],
    thresholds: { deterioration: 5, improvement: 5, dischargeBelow: 20 },
    rci: { sd: 5.0, reliability: 0.85 },
  },
  items: [
    { order: 1, textFa: "احساس شاد و با‌روحیه بوده‌ام", responseType: "likert", options: WHO5_OPTIONS },
    { order: 2, textFa: "احساس آرام و آسوده بوده‌ام", responseType: "likert", options: WHO5_OPTIONS },
    { order: 3, textFa: "احساس پرانرژی و فعال بوده‌ام", responseType: "likert", options: WHO5_OPTIONS },
    { order: 4, textFa: "با احساس تازگی و استراحت‌کردگی از خواب بیدار شده‌ام", responseType: "likert", options: WHO5_OPTIONS },
    { order: 5, textFa: "زندگی روزانه‌ام پر از چیزهای جالب و دلبخواهی بوده است", responseType: "likert", options: WHO5_OPTIONS },
  ],
};

const ISI_SEV: ItemOptions = {
  type: "likert",
  labels: ["اصلاً", "خفیف", "متوسط", "شدید", "خیلی شدید"],
  values: [0, 1, 2, 3, 4],
};
const ISI_SAT: ItemOptions = {
  type: "likert",
  labels: ["خیلی راضی", "راضی", "متوسط", "ناراضی", "خیلی ناراضی"],
  values: [0, 1, 2, 3, 4],
};
const ISI_IMP: ItemOptions = {
  type: "likert",
  labels: ["اصلاً مختل نمی‌کند", "کمی", "متوسط", "زیاد", "خیلی زیاد"],
  values: [0, 1, 2, 3, 4],
};

const isi: SeedInstrument = {
  code: "ISI",
  titleFa: "شاخص شدت بی‌خوابی (ISI)",
  introFa: "لطفاً به بی‌خوابی/مشکل خواب خود در دو هفته گذشته پاسخ دهید.",
  category: "insomnia",
  type: "clinician_test",
  direction: "lower_better",
  estMinutes: 3,
  licenseStatus: "free",
  licenseNotes:
    "ISI (Morin) برای استفاده بالینی و پژوهشی با ذکر منبع آزاد است. ترجمه فارسی این سامانه کاری است؛ پیش از انتشار با نسخه هنجاریابی‌شده تأیید شود (۹.۴). پارامترهای RCI (SD=۶، پایایی ۰٫۸۰) موقت است.",
  scoringRule: { method: "sum", min: 0, max: 28, reverse: [], reverseMax: 4 },
  interpretationRule: {
    bands: [
      { min: 0, max: 7, key: "none", label: "بدون بی‌خوابی بالینی", color: "emerald" },
      { min: 8, max: 14, key: "subthreshold", label: "زیرآستانه", color: "sky" },
      { min: 15, max: 21, key: "moderate", label: "متوسط", color: "amber" },
      { min: 22, max: 28, key: "severe", label: "شدید", color: "red" },
    ],
    thresholds: { deterioration: 6, improvement: 6 },
    rci: { sd: 6.0, reliability: 0.8 },
  },
  items: [
    { order: 1, textFa: "شدت مشکل در به‌خواب‌رفتن شما چقدر بوده است؟", responseType: "likert", options: ISI_SEV },
    { order: 2, textFa: "شدت مشکل در خواب‌ماندن شما چقدر بوده است؟", responseType: "likert", options: ISI_SEV },
    { order: 3, textFa: "مشکل زود از خواب بیدار شدن شما چقدر بوده است؟", responseType: "likert", options: ISI_SEV },
    { order: 4, textFa: "از الگوی فعلی خواب خود چقدر رضایت دارید؟", responseType: "likert", options: ISI_SAT },
    { order: 5, textFa: "بی‌خوابی تا چه اندازه عملکرد روزانه شما را مختل کرده است؟", responseType: "likert", options: ISI_IMP },
    { order: 6, textFa: "بی‌خوابی تا چه اندازه کیفیت زندگی شما را مختل کرده است؟", responseType: "likert", options: ISI_IMP },
    { order: 7, textFa: "چقدر نگران و پریشان از مشکل خواب خود بوده‌اید؟", responseType: "likert", options: ISI_IMP },
  ],
};

const WSAS_OPTIONS: ItemOptions = {
  type: "likert",
  labels: ["اصلاً مختل نشده", "کمی", "متوسط", "زیاد", "به‌شدت مختل شده"],
  values: [0, 2, 4, 6, 8],
};

const wsas: SeedInstrument = {
  code: "WSAS",
  titleFa: "مقیاس سازگاری کاری و اجتماعی (WSAS)",
  introFa: "به‌خاطر مشکلی که برای آن درمان می‌گیرید، چقدر هر یک از حوزه‌های زیر در زندگی شما مختل شده است؟",
  category: "function",
  type: "clinician_test",
  direction: "lower_better",
  estMinutes: 1,
  licenseStatus: "free",
  licenseNotes:
    "WSAS (Mundt) با اجازه و ذکر منبع آزاد استفاده می‌شود. ترجمه فارسی کاری؛ تأیید با نسخه هنجاریابی‌شده لازم است (۹.۴). پارامترهای RCI (SD=۱۰، پایایی ۰٫۸۰) موقت است.",
  scoringRule: { method: "sum", min: 0, max: 40, reverse: [], reverseMax: 8 },
  interpretationRule: {
    bands: [
      { min: 0, max: 9, key: "none", label: "بدون اختلال قابل‌توجه", color: "emerald" },
      { min: 10, max: 20, key: "moderate", label: "اختلال متوسط", color: "amber" },
      { min: 21, max: 40, key: "severe", label: "اختلال شدید", color: "red" },
    ],
    thresholds: { deterioration: 10, improvement: 10 },
    rci: { sd: 10.0, reliability: 0.8 },
  },
  items: [
    { order: 1, textFa: "کار، شغل یا کارهای خانه و روزمره", responseType: "likert", options: WSAS_OPTIONS },
    { order: 2, textFa: "لذت‌بردن از سرگرمی‌ها و تفریحات", responseType: "likert", options: WSAS_OPTIONS },
    { order: 3, textFa: "روابط و ارتباط با اعضای خانواده و دوستان", responseType: "likert", options: WSAS_OPTIONS },
    { order: 4, textFa: "شرکت در فعالیت‌های اجتماعی", responseType: "likert", options: WSAS_OPTIONS },
    { order: 5, textFa: "روابط عاطفی و صمیمی", responseType: "likert", options: WSAS_OPTIONS },
  ],
};

/** نمونه گیت مجوز (۹.۴): آزمون تجاری، بدون آیتم و قفل — تا تأیید توافق‌نامه فعال نمی‌شود */
const bdi2: SeedInstrument = {
  code: "BDI2",
  titleFa: "مقیاس افسردگی بک — نسخه دوم (BDI-II)",
  introFa: "",
  category: "depression",
  type: "clinician_test",
  direction: "lower_better",
  estMinutes: 10,
  licenseStatus: "commercial",
  licenseNotes:
    "مقیاس تجاری؛ استفاده نیازمند توافق‌نامه مجوز با ناشر و نسخه فارسی هنجاریابی‌شده است (بخش ۹.۴ PRD). تا تأیید مجوز، آزمون در کتابخانه قفل می‌ماند و آیتم‌های آن در سامانه بارگذاری نمی‌شود.",
  active: false,
  scoringRule: { method: "sum", min: 0, max: 63, reverse: [], reverseMax: 3 },
  interpretationRule: {
    bands: [
      { min: 0, max: 13, key: "minimal", label: "حداقل", color: "emerald" },
      { min: 14, max: 19, key: "mild", label: "خفیف", color: "sky" },
      { min: 20, max: 28, key: "moderate", label: "متوسط", color: "amber" },
      { min: 29, max: 63, key: "severe", label: "شدید", color: "red" },
    ],
    thresholds: {},
  },
  items: [],
};

export const SEED_INSTRUMENTS: SeedInstrument[] = [phq9, gad7, srs, who5, isi, wsas, bdi2];
