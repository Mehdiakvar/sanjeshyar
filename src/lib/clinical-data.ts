/**
 * داده‌های بالینی استاندارد برای فرم پذیرش و یادداشت‌های جلسه — سنجش‌یار
 * منابع علمی:
 *  - MSE: الگوی استاندارد معاینه وضعیت روانی (MSE) — نسخه مرجع بالینی ( Kaplan & Sadock's Synopsis )
 *  - خطاهای شناختی: چک‌لیست رسمی David Burns (Feeling Good / The Feeling Good Handbook)
 *  - سازوکارهای دفاعی: سلسله‌مراتب چهارسطحی Vaillant (Pathological / Immature / Neurotic / Mature)
 *  - طرحواره‌درمانی: ۱۸ طرحواره نارسفرهنگی یانگ در ۵ حوزه + فهرست استاندارد مدها (Young, Klosko & Weishaar, 2003)
 *  - CCRT: الگوی تم конфلیکت محوری رابطه Luborsky (Wish / RO / RS)
 *  - Hexaflex: شش فرآیند انعطاف‌پذیری روان‌شناختی ACT (Hayes, Strosahl & Wilson)
 */

// ═══════════════════════════════════════════════════════════════════════════
// معاینه وضعیت روانی (MSE) — چک‌باکس چندانتخابی سریع
// ═══════════════════════════════════════════════════════════════════════════

export type MseOption = { value: string; label: string; en?: string };
export type MseSection = { key: string; titleFa: string; titleEn: string; options: MseOption[] };

export const MSE_SECTIONS: MseSection[] = [
  {
    key: "appearance",
    titleFa: "ظاهر و آراستگی",
    titleEn: "Appearance",
    options: [
      { value: "groomed", label: "مناسب و آراسته", en: "Well-groomed" },
      { value: "disheveled", label: "نامرتب", en: "Disheveled" },
      { value: "bizarre", label: "عجیب و غیرعادی", en: "Bizarre" },
      { value: "poor_hygiene", label: "بهداشت ضعیف", en: "Poor hygiene" },
    ],
  },
  {
    key: "behavior",
    titleFa: "رفتار و فعالیت حرکتی",
    titleEn: "Behavior / Motor Activity",
    options: [
      { value: "normal_cooperative", label: "طبیعی و همکار", en: "Cooperative" },
      { value: "agitation", label: "بی‌قراری روانی-حرکتی", en: "Psychomotor agitation" },
      { value: "retardation", label: "کندی روانی-حرکتی", en: "Psychomotor retardation" },
      { value: "aggressive", label: "پرخاشگر", en: "Aggressive" },
      { value: "withdrawn", label: "گسسته/منزوی", en: "Withdrawn" },
      { value: "catatonic", label: "کاتاتونی", en: "Catatonic" },
    ],
  },
  {
    key: "speech",
    titleFa: "تکلم",
    titleEn: "Speech",
    options: [
      { value: "normal", label: "سرعت و حجم طبیعی", en: "Normal rate/volume" },
      { value: "pressured", label: "پرفشار/تند", en: "Rapid / Pressured" },
      { value: "slow", label: "آرام/کم‌حرف", en: "Slow / Sparse" },
      { value: "stuttering", label: "لکنت", en: "Stuttering" },
      { value: "incoherent", label: "نامفهوم", en: "Incoherent" },
      { value: "mute", label: "لال (بی‌تکلم)", en: "Mute" },
    ],
  },
  {
    key: "mood",
    titleFa: "خلق (گزارش مراجع)",
    titleEn: "Mood",
    options: [
      { value: "euthymic", label: "یوتایمیک (طبیعی)", en: "Euthymic" },
      { value: "depressed", label: "افسرده", en: "Depressed" },
      { value: "anxious", label: "مضطرب", en: "Anxious" },
      { value: "angry", label: "خشمگین", en: "Angry" },
      { value: "irritable", label: "زودرنج", en: "Irritable" },
      { value: "elated", label: "سرخوش", en: "Elated" },
      { value: "dysphoric", label: "دلسرد/ناراحت", en: "Dysphoric" },
    ],
  },
  {
    key: "affect",
    titleFa: "عاطفه (مشاهده درمانگر)",
    titleEn: "Affect",
    options: [
      { value: "congruent", label: "همخوان با خلق", en: "Congruent" },
      { value: "incongruent", label: "ناهمخوان", en: "Incongruent" },
      { value: "restricted", label: "محدود", en: "Restricted" },
      { value: "blunted", label: "کند/کاهش‌یافته", en: "Blunted" },
      { value: "flat", label: "تخت/سطحی", en: "Flat" },
      { value: "labile", label: "متغیر", en: "Labile" },
    ],
  },
  {
    key: "thought_process",
    titleFa: "فرآیند فکر",
    titleEn: "Thought Process",
    options: [
      { value: "logical", label: "منطقی و هدفمند", en: "Logical / Goal-directed" },
      { value: "flight", label: "پرش افکار", en: "Flight of ideas" },
      { value: "circumstantial", label: "حاشیه‌پردازی", en: "Circumstantiality" },
      { value: "tangential", label: "تفکر مماس", en: "Tangentiality" },
      { value: "loose", label: "پیوند شل/گسسته", en: "Loose associations" },
      { value: "blocking", label: "قطع فکر", en: "Thought blocking" },
    ],
  },
  {
    key: "thought_content",
    titleFa: "محتوای فکر",
    titleEn: "Thought Content",
    options: [
      { value: "clear", label: "بدون پاتولوژی آشکار", en: "No apparent pathology" },
      { value: "reference", label: "توهم ربط/ارجاع", en: "Ideas of reference" },
      { value: "persecutory", label: "توهم تعقیب", en: "Persecutory delusions" },
      { value: "grandiose", label: "توهم عظمت/بزرگ‌منشی", en: "Grandiose delusions" },
      { value: "somatic", label: "توهم جسمانی", en: "Somatic delusions" },
      { value: "control", label: "درج/سلب/پخش فکر", en: "Insertion / Withdrawal / Broadcasting" },
      { value: "obsessions", label: "افکار وسواسی", en: "Obsessions" },
      { value: "phobias", label: "ترس‌های بیمارگونه", en: "Phobias" },
      { value: "si", label: "افکار خودکشی", en: "Suicidal ideation" },
      { value: "hi", label: "افکار آسیب به دیگران", en: "Homicidal ideation" },
    ],
  },
  {
    key: "perception",
    titleFa: "ادراک",
    titleEn: "Perception",
    options: [
      { value: "intact", label: "بدون اختلال ادراکی", en: "No perceptual disturbance" },
      { value: "auditory", label: "توهم شنوایی", en: "Auditory hallucinations" },
      { value: "visual", label: "توهم بینایی", en: "Visual hallucinations" },
      { value: "olfactory", label: "توهم بویایی/چشایی", en: "Olfactory/Gustatory" },
      { value: "tactile", label: "توهم لامسه", en: "Tactile" },
      { value: "illusions", label: "توهم ناقص", en: "Illusions" },
      { value: "depersonalization", label: "شخصیت‌زدایی", en: "Depersonalization" },
      { value: "derealization", label: "واقعیت‌زدایی", en: "Derealization" },
    ],
  },
  {
    key: "cognition",
    titleFa: "شناخت",
    titleEn: "Cognition",
    options: [
      { value: "alert_oriented", label: "هوشیار و مکان-زمان-شخص‌آگاه", en: "Alert & Oriented ×3" },
      { value: "attention_impaired", label: "اختلال توجه/تمرکز", en: "Impaired attention" },
      { value: "memory_impaired", label: "اختلال حافظه", en: "Memory impairment" },
    ],
  },
  {
    key: "insight",
    titleFa: "بینش",
    titleEn: "Insight",
    options: [
      { value: "full", label: "کامل", en: "Good/Full" },
      { value: "partial", label: "نسبی/جزئی", en: "Partial" },
      { value: "absent", label: "فاقد بینش", en: "Absent" },
    ],
  },
  {
    key: "judgment",
    titleFa: "قضاوت",
    titleEn: "Judgment",
    options: [
      { value: "intact", label: "سالم", en: "Intact" },
      { value: "impaired", label: "مختل", en: "Impaired" },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// خطاهای شناختی — چک‌لیست رسمی Burns (۱۳ خطا)
// ═══════════════════════════════════════════════════════════════════════════

export const COGNITIVE_DISTORTIONS: { value: string; label: string; en: string }[] = [
  { value: "all_or_nothing", label: "تفکر همه یا هیچ", en: "All-or-nothing thinking" },
  { value: "catastrophizing", label: "فاجعه‌سازی", en: "Catastrophizing" },
  { value: "mind_reading", label: "ذهن‌خوانی", en: "Mind reading" },
  { value: "fortune_telling", label: "پیش‌گویی", en: "Fortune telling" },
  { value: "negative_filter", label: "فیلتر منفی (ذهنی)", en: "Mental filter / negative filter" },
  { value: "overgeneralization", label: "تعمیم افراطی", en: "Overgeneralization" },
  { value: "personalization", label: "شخصی‌سازی", en: "Personalization" },
  { value: "shoulds", label: "جملات بایدها و نبایدها", en: "Should statements" },
  { value: "labeling", label: "برچسب زدن", en: "Labeling" },
  { value: "emotional_reasoning", label: "استدلال هیجانی", en: "Emotional reasoning" },
  { value: "discounting_positive", label: "ناچیزشمردن مثبت‌ها", en: "Discounting the positive" },
  { value: "magnification", label: "بزرگ‌نمایی/کوچک‌نمایی", en: "Magnification and minimization" },
  { value: "blame", label: "سرزنش", en: "Blame" },
];

// ═══════════════════════════════════════════════════════════════════════════
// سازوکارهای دفاعی — سلسله‌مراتب چهار سطحی Vaillant
// ═══════════════════════════════════════════════════════════════════════════

export const DEFENSE_LEVELS: {
  key: string;
  titleFa: string;
  titleEn: string;
  hint: string;
  options: { value: string; label: string; en: string }[];
}[] = [
  {
    key: "mature",
    titleFa: "سطح بلوغ (سازگارانه)",
    titleEn: "Mature defenses",
    hint: "بالاترین سطح کارکرد — سازگاری پایدار و بلوغ هیجانی",
    options: [
      { value: "sublimation", label: "والایش", en: "Sublimation" },
      { value: "altruism", label: "خودگزینی/نفع‌گرایی", en: "Altruism" },
      { value: "anticipation", label: "پیش‌بینی", en: "Anticipation" },
      { value: "humor", label: "شوخ‌طبعی", en: "Humor" },
      { value: "suppression", label: "مهار آگاهانه", en: "Suppression" },
    ],
  },
  {
    key: "neurotic",
    titleFa: "سطح روان‌رنجی",
    titleEn: "Neurotic defenses",
    hint: "شایع در ساختار روان‌رنجی؛ تغییر اضطراب اما با هزینه",
    options: [
      { value: "repression", label: "سرکوب", en: "Repression" },
      { value: "reaction_formation", label: "تشکیل واکنشی", en: "Reaction formation" },
      { value: "intellectualization", label: "هوش‌ورزی", en: "Intellectualization" },
      { value: "isolation_of_affect", label: "تفکیک هیجان", en: "Isolation of affect" },
      { value: "rationalization", label: "توجیه‌عقلانی", en: "Rationalization" },
      { value: "displacement", label: "جابه‌جایی", en: "Displacement" },
      { value: "inhibition", label: "ممانعت/درماندگی", en: "Inhibition" },
    ],
  },
  {
    key: "immature",
    titleFa: "سطح نابالغ",
    titleEn: "Immature defenses",
    hint: "شایع در اختلالات شخصیت و ساختار نابالغ؛ تنظیم هیجانی محدود",
    options: [
      { value: "projection", label: "فرافکنی", en: "Projection" },
      { value: "projective_identification", label: "همانندسازی فرافکنانه", en: "Projective identification" },
      { value: "denial", label: "انکار", en: "Denial" },
      { value: "splitting", label: "دوپاره‌سازی", en: "Splitting" },
      { value: "passive_aggression", label: "ایذایی‌سازی (خشونت منفعل)", en: "Passive aggression" },
      { value: "acting_out", label: "برون‌ریزی عملی", en: "Acting out" },
      { value: "somatization", label: "بیماری‌سازی", en: "Somatization" },
      { value: "conversion", label: "بدلی‌سازی (تبدیلی)", en: "Conversion" },
      { value: "dissociation", label: "تجزیه", en: "Dissociation" },
      { value: "autistic_fantasy", label: "فانتزی گوشه‌گیرانه", en: "Autistic fantasy" },
      { value: "turning_against_self", label: "گرداندن به خود", en: "Turning against self" },
    ],
  },
  {
    key: "pathological",
    titleFa: "سطح پاتولوژیک (روان‌پریشی)",
    titleEn: "Pathological defenses",
    hint: "خطرناک‌ترین سطح — گسست از واقعیت مشترک",
    options: [
      { value: "psychotic_denial", label: "انکار روان‌پریشی", en: "Psychotic denial" },
      { value: "delusional_projection", label: "فرافکنی هذیانی", en: "Delusional projection" },
      { value: "autistic_distortion", label: "تحریف گوشه‌گیرانه", en: "Autistic distortion" },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// طرحواره‌درمانی — ۱۸ طرحواره نارسفرهنگی یانگ در ۵ حوزه
// ═══════════════════════════════════════════════════════════════════════════

export const SCHEMA_DOMAINS: {
  key: string;
  titleFa: string;
  titleEn: string;
  schemas: { value: string; label: string; en: string }[];
}[] = [
  {
    key: "disconnection",
    titleFa: "حوزه ۱ — گسست و طرد",
    titleEn: "Disconnection & Rejection",
    schemas: [
      { value: "ab", label: "رهاشدگی/بی‌ثباتی", en: "Abandonment/Instability" },
      { value: "ma", label: "بی‌اعتمادی/سوءاستفاده", en: "Mistrust/Abuse" },
      { value: "ed", label: "محرومیت هیجانی", en: "Emotional Deprivation" },
      { value: "ds", label: "نقص/شرم", en: "Defectiveness/Shame" },
      { value: "si", label: "انزوای اجتماعی/غربت", en: "Social Isolation/Alienation" },
    ],
  },
  {
    key: "autonomy",
    titleFa: "حوزه ۲ — خودمختاری و عملکرد مختل",
    titleEn: "Impaired Autonomy & Performance",
    schemas: [
      { value: "di", label: "وابستگی/ناتوانی", en: "Dependence/Incompetence" },
      { value: "vh", label: "آسیب‌پذیری در برابر خطر", en: "Vulnerability to Harm" },
      { value: "en", label: "درهم‌تنیدگی/خودِ تکامل‌نیافته", en: "Enmeshment/Undeveloped Self" },
      { value: "fa", label: "شکست", en: "Failure" },
    ],
  },
  {
    key: "limits",
    titleFa: "حوزه ۳ — محدودیت‌های مختل",
    titleEn: "Impaired Limits",
    schemas: [
      { value: "et", label: "حق‌طلبانه/بزرگ‌منشی", en: "Entitlement/Grandiosity" },
      { value: "is", label: "خودکنترلی/انضباط ناکافی", en: "Insufficient Self-Control" },
    ],
  },
  {
    key: "other_directed",
    titleFa: "حوزه ۴ — جهت‌گیری به دیگران",
    titleEn: "Other-Directedness",
    schemas: [
      { value: "sb", label: "اطاعت/تسلیم", en: "Subjugation" },
      { value: "ss", label: "ایثار", en: "Self-Sacrifice" },
      { value: "as", label: "تأییدجویی/دست‌مریزادی", en: "Approval-Seeking" },
    ],
  },
  {
    key: "overvigilance",
    titleFa: "حوزه ۵ — مراقبت افراطی و بازداری",
    titleEn: "Overvigilance & Inhibition",
    schemas: [
      { value: "np", label: "منفی‌بینی/بدبینی", en: "Negativity/Pessimism" },
      { value: "ei", label: "بازداری هیجانی", en: "Emotional Inhibition" },
      { value: "us", label: "استانداردهای سرسختانه/انتقادگری افراطی", en: "Unrelenting Standards" },
      { value: "pu", label: "تنبیه‌گری", en: "Punitiveness" },
    ],
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// طرحواره‌درمانی — فهرست استاندارد مدها (Young, Klosko & Weishaar, 2003) در ۴ خانواده
// ═══════════════════════════════════════════════════════════════════════════

export const SCHEMA_MODE_GROUPS: {
  key: string;
  titleFa: string;
  titleEn: string;
  modes: { value: string; label: string; en: string }[];
}[] = [
  {
    key: "child",
    titleFa: "مدهای کودک",
    titleEn: "Innate Child Modes",
    modes: [
      { value: "vulnerable_child", label: "کودک آسیب‌پذیر", en: "Vulnerable Child" },
      { value: "angry_child", label: "کودک خشمگین", en: "Angry Child" },
      { value: "enraged_child", label: "کودک خشم وحشیانه (غَرّان)", en: "Enraged Child" },
      { value: "impulsive_child", label: "کودک تکانشگر/بی‌انضباط", en: "Impulsive/Undisciplined Child" },
      { value: "happy_child", label: "کودک شاد/راضی", en: "Contented/Happy Child" },
    ],
  },
  {
    key: "parent",
    titleFa: "مدهای والد ناسازگار",
    titleEn: "Maladaptive Parent Modes",
    modes: [
      { value: "punitive_parent", label: "والد تنبیه‌گر", en: "Punitive Parent" },
      { value: "demanding_parent", label: "والد سخت‌گیر/منتقد (پرتوقع)", en: "Demanding/Critical Parent" },
    ],
  },
  {
    key: "coping",
    titleFa: "مدهای مقابله‌ای ناسازگار",
    titleEn: "Maladaptive Coping Modes",
    modes: [
      { value: "compliant_surrenderer", label: "تسلیم‌شدهٔ مطیع", en: "Compliant Surrenderer" },
      { value: "detached_protector", label: "محافظ گسسته (اجتناب)", en: "Detached Protector" },
      { value: "detached_self_sooother", label: "محافظ خودآرام‌گر (خود-تن‌آرایی)", en: "Detached Self-Soother" },
      { value: "overcompensator", label: "جبران‌گر افراطی", en: "Overcompensator" },
      { value: "self_aggrandizer", label: "خودبزرگ‌بین (خودستایش‌گر)", en: "Self-Aggrandizer" },
      { value: "bully_attack", label: "ارعابگر و حمله‌گر", en: "Bully & Attack" },
    ],
  },
  {
    key: "healthy",
    titleFa: "بزرگسال سالم",
    titleEn: "Healthy Adult Mode",
    modes: [{ value: "healthy_adult", label: "بزرگسال سالم", en: "Healthy Adult" }],
  },
];

export const SCHEMA_TECHNIQUES: { value: string; label: string; en: string }[] = [
  { value: "imagery_rescripting", label: "بازوالدینی تصویری", en: "Imagery Rescripting" },
  { value: "chair_work", label: "تکنیک صندلی‌ها", en: "Chair Work" },
  { value: "empathic_confrontation", label: "رویارویی همدلانه", en: "Empathic Confrontation" },
  { value: "flashcards", label: "کارت‌های آموزشی", en: "Flashcards" },
  { value: "limited_reparenting", label: "والدگری محدود", en: "Limited Reparenting" },
  { value: "schema_diary", label: "دفتر ثبت طرحواره", en: "Schema Diary" },
  { value: "mode_dialogue", label: "گفت‌وگوی بین مدها", en: "Mode Dialogue" },
  { value: "behavioral_pattern_breaking", label: "شکستن الگوی رفتاری", en: "Behavioral Pattern Breaking" },
  { value: "cognitive_techniques", label: "کار شناختی طرحواره‌ای", en: "Cognitive Strategies" },
  { value: "experiential", label: "تکنیک‌های تجربی", en: "Experiential Techniques" },
];

// ═══════════════════════════════════════════════════════════════════════════
// مواد — دسته‌های استاندارد تاریخچه مصرف (رعایت بافت ایران)
// ═══════════════════════════════════════════════════════════════════════════

export const SUBSTANCE_CATEGORIES: { key: string; label: string; en: string }[] = [
  { key: "alcohol", label: "الکل", en: "Alcohol" },
  { key: "tobacco", label: "دخانیات/نیکوتین", en: "Tobacco/Nicotine" },
  { key: "opioids", label: "تریاک/شیره/مواد افیونی", en: "Opioids" },
  { key: "stimulants", label: "محرک‌ها (شیشه/کوکائین)", en: "Stimulants" },
  { key: "cannabis", label: "حشیش/ماریجوانا", en: "Cannabis" },
  { key: "sedatives", label: "آرام‌بخش/خواب‌آور (بدون نسخه)", en: "Sedatives/Hypnotics" },
  { key: "hallucinogens", label: "مواد توهم‌زا", en: "Hallucinogens" },
  { key: "inhalants", label: "مواد استنشاقی/حلال‌ها", en: "Inhalants" },
  { key: "other", label: "سایر", en: "Other" },
];

export const SUBSTANCE_STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "never", label: "هرگز" },
  { value: "past", label: "مصرف قبلی (قطع‌شده)" },
  { value: "occasional", label: "مصرف فعلی — گاهی" },
  { value: "regular", label: "مصرف فعلی — منظم" },
  { value: "dependent", label: "وابستگی/اختلال مصرف" },
];

// ═══════════════════════════════════════════════════════════════════════════
// ارزیابی خطر — سطح‌بندی افکار خودکشی (چارچوب غربالگری کلمبیا C-SSRS)
// ═══════════════════════════════════════════════════════════════════════════

export const SI_LEVELS: { value: string; label: string; hint: string }[] = [
  { value: "none", label: "ندارد", hint: "بدون افکار مرگ یا خودکشی" },
  { value: "passive", label: "غیرفعال (Passive)", hint: "تمایل به مرگ/نبودن بدون قصد و برنامه عملی" },
  { value: "active", label: "فعال (Active)", hint: "افکار خودکشی فعال بدون برنامه مشخص" },
  { value: "active_plan", label: "فعال با برنامه (With Plan)", hint: "برنامه مشخص ذهنی برای اقدام" },
  { value: "active_plan_means", label: "فعال با برنامه و ابزار (With Means)", hint: "دسترسی به ابزار/برنامه عملیاتی — بالاترین سطح خطر" },
];

export const RISK_OVERALL_LEVELS: { value: string; label: string; hint: string }[] = [
  { value: "low", label: "کم", hint: "بدون خطر فوری؛ پیگیری معمول" },
  { value: "moderate", label: "متوسط", hint: "نیازمند طرح ایمنی و پایش نزدیک" },
  { value: "high", label: "بالا — نشانگر قرمز", hint: "فعال‌سازی پرچم قرمز پروفایل و اقدام فوری طبق پروتکل" },
];

// سطح‌بندی فکر آسیب به دیگران (هم‌ساخت با C-SSRS)
export const HI_LEVELS: { value: string; label: string; hint: string }[] = [
  { value: "none", label: "ندارد", hint: "بدون افکار آسیب به دیگران" },
  { value: "passive", label: "غیرفعال", hint: "تصورات گذرا بدون قصد و برنامه" },
  { value: "active", label: "فعال", hint: "افکار فعال آسیب به دیگری — ارزیابی دقیق قصد، هدف و دسترسی لازم است" },
];

// خودکشی‌گری غیرخودکشی (NSSI)
export const NSSI_STATUS: { value: string; label: string; hint: string }[] = [
  { value: "none", label: "ندارد", hint: "بدون سابقه آسیب عمدی به خود" },
  { value: "past", label: "سابقه قبلی (قطع‌شده)", hint: "آسیب‌رسانی بدون قصد مرگ در گذشته؛ فعلاً قطع شده" },
  { value: "recent", label: "اخیر/فعلی", hint: "آسیب عمدی در ماه‌های اخیر — نیازمند طرح ایمنی" },
];

// ═══════════════════════════════════════════════════════════════════════════
// ACT — Hexaflex: شش فرآیند انعطاف‌پذیری روان‌شناختی (Hayes, Strosahl & Wilson)
// ═══════════════════════════════════════════════════════════════════════════

export const HEXAFLEX_DIMENSIONS: { value: string; label: string; en: string; desc: string }[] = [
  {
    value: "acceptance",
    label: "پذیرش",
    en: "Acceptance",
    desc: "پذیرش فعالِ تجربه‌های درونی ناخوشایند بدون تلاش برای تغییر یا کنترل آن‌ها",
  },
  {
    value: "defusion",
    label: "گسست شناختی",
    en: "Cognitive Defusion",
    desc: "خروج از درهم‌تنیدگی با افکار؛ نگاه کردن به فکر به‌جای نگاه کردن از دلِ فکر",
  },
  {
    value: "present_moment",
    label: "تماس با لحظه حال",
    en: "Contact with the Present Moment",
    desc: "آگاهی منعطف و داوطلبانه از آنچه اینجا و اکنون رخ می‌دهد",
  },
  {
    value: "self_as_context",
    label: "خودِ ناظر (خود به‌مثابه زمینه)",
    en: "Self-as-Context",
    desc: "تماس با خودِ ناظر و وسیع — جایگاهی که از آن مشاهده می‌کنیم، نه محتوای مشاهده‌شده",
  },
  {
    value: "values",
    label: "ارزش‌ها",
    en: "Values",
    desc: "کیفیتی برگزیده و مداوم از کنشگری؛ مسیر زندگی مطلوب چیست؟",
  },
  {
    value: "committed_action",
    label: "اقدام متعهدانه",
    en: "Committed Action",
    desc: "کنش مؤثر و مبتنی بر ارزش‌ها، حتی در حضور موانع درونی",
  },
];

// ═══════════════════════════════════════════════════════════════════════════
// روان‌تحلیلی — CCRT: تمِ مرکزی تعارض روابط (Luborsky)
// ساختار استاندارد: آرزو (W) / واکنش دیگری (RO) / واکنش خود (RS)
// ═══════════════════════════════════════════════════════════════════════════

export const CCRT_WISH_CATEGORIES: { value: string; label: string; en: string }[] = [
  { value: "to_be_loved", label: "دوست داشته شود / محبت ببیند", en: "To be loved" },
  { value: "to_be_accepted", label: "پذیرفته شود", en: "To be accepted" },
  { value: "to_be_close", label: "نزدیکی و صمیمیت داشته باشد", en: "To be close" },
  { value: "to_be_understood", label: "فهمیده شود", en: "To be understood" },
  { value: "to_be_independent", label: "مستقل باشد", en: "To be independent" },
  { value: "to_be_controlled", label: "کنترل/هدایت شود", en: "To be controlled" },
  { value: "to_control_other", label: "دیگری را کنترل/نفوذ کند", en: "To control/influence other" },
  { value: "to_be_harm_noone", label: "به کسی آسیب نرساند", en: "To not harm others" },
  { value: "to_be_helped", label: "کمک و حمایت ببیند", en: "To be helped / taken care of" },
  { value: "to_be_resented", label: "قهر/ناخشنودی دیگری را تحریک کند", en: "To be resented" },
  { value: "to_be_loved_and_helped", label: "دوست داشته و حمایت شود", en: "To be loved and helped" },
  { value: "to_be_enjoyed", label: "لذت‌بخش و خوشایند باشد", en: "To be enjoyed" },
  { value: "to_be_admired", label: "تحسین و تحسین‌طلبی", en: "To be admired" },
  { value: "other", label: "سایر (توضیح در متن آزاد)", en: "Other" },
];

/** مثال‌های استاندارد بازوی «واکنش دیگری» و «واکنش خود» برای راهنمای فرم */
export const CCRT_EXAMPLES: {
  roExamplesFa: string[];
  rsExamplesFa: string[];
} = {
  roExamplesFa: [
    "دیگری من را رد می‌کند/طرد می‌کند",
    "دیگری مرا نادیده می‌گیرد",
    "دیگری به من اعتماد ندارد",
    "دیگری کنترلم می‌کند/سلطه می‌کند",
    "دیگری من را ناامید می‌کند",
  ],
  rsExamplesFa: [
    "احساس رد شدن، خشم، ناراحتی می‌کنم",
    "عقب می‌کشم و گسسته می‌شوم",
    "تسلیم می‌شوم/اطاعت می‌کنم",
    "خشمگین و عصبانی می‌شوم",
    "ناامید و درمانده می‌شوم",
  ],
};

/** جایگاه‌های استاندارد محتوای ناهشیار در فرم روان‌تحلیلی */
export const UNCONSCIOUS_TOPICS: { value: string; label: string; en: string; desc: string }[] = [
  { value: "dreams", label: "خواب و رؤیا", en: "Dreams", desc: "محتوای رؤیا، تداعی‌های مرتبط و نقش‌های درون‌رویا" },
  { value: "slips", label: "لغزش‌های کلامی / پاراپراکسیس", en: "Slips of the tongue", desc: "خطاهای گفتار و عمل فراموش‌شده (Freud, 1901)" },
  { value: "fantasies", label: "خیال‌پردازی و تصورات", en: "Fantasies", desc: "رویاهای بیدار و سناریوهای ذهنی تکرارشونده" },
  { value: "free_association", label: "تداعی آزاد", en: "Free association", desc: "مواد تداعی‌شده در جلسه" },
  { value: "transference_obj", label: "شیء انتقالی روابط اولیه", en: "Early object relations", desc: "بازآفرینی الگوهای روابط اولیه در جلسه" },
];
