/**
 * کتابخانه تشخیص‌های بالینی — بر اساس DSM-5-TR (کدهای ICD-10-CM) + نگاشت ICD-11
 * کدهای F همان کدهای ICD-10-CM هستند که DSM-5-TR رسماً برای تشخیص‌ها تعیین کرده است.
 * کدهای ICD-11 فقط جایی درج شده‌اند که از مرجع رسمی تأیید شده‌اند (WHO ICD-11 MMS).
 * جستجو: نرمال‌سازی فارسی/انگلیسی/ارقام و تطبیق شامل‌وار.
 *
 * منبع نگاشت ICD-11: WHO ICD-11 MMS + پیوست D (DSM-5-TR ↔ ICD-11 cross-reference).
 */

export type DxChapter = {
  key: string;
  labelFa: string;
};

export type DxEntry = {
  code: string; // ICD-10-CM (کد رسمی DSM-5-TR)
  fa: string; // نام فارسی
  en: string; // نام انگلیسی
  chapter: string; // کلید فصل DSM-5-TR
  icd11?: string; // کد ICD-11 در صورت تأیید
};

export const DX_CHAPTERS: DxChapter[] = [
  { key: "neurodev", labelFa: "اختلالات عصبی-رشدی" },
  { key: "psychosis", labelFa: "طیف اسکیزوفرنی و سایر روان‌پریشی‌ها" },
  { key: "bipolar", labelFa: "دوقطبی و اختلالات مرتبط" },
  { key: "depressive", labelFa: "افسردگی و اختلالات مرتبط" },
  { key: "anxiety", labelFa: "اضطراب، وسواس-عملی و آسیب/استرس‌زای" },
  { key: "dissociative", labelFa: "تفکیکی" },
  { key: "somatic", labelFa: "علائم جسمی و مرتبط" },
  { key: "feeding", labelFa: "خوردن و خوراک" },
  { key: "sleep", labelFa: "خواب-بیداری" },
  { key: "sexual", labelFa: "عملکرد جنسی و نارضایتی جنسیتی" },
  { key: "disruptive", labelFa: "مخرب، کنترل تکانه و سلوک" },
  { key: "substance", labelFa: "مصرف مواد و اعتیاد" },
  { key: "neurocognitive", labelFa: "شناختی-عصبی (زوال عقل)" },
  { key: "personality", labelFa: "اختلالات شخصیت" },
  { key: "other", labelFa: "سایر / نامشخص" },
];

export const DIAGNOSES: DxEntry[] = [
  // ─── عصبی-رشدی ─────────────────────────────────────────────────────────
  { code: "F84.0", fa: "اختلال طیف اوتیسم", en: "Autism spectrum disorder", chapter: "neurodev", icd11: "6A02" },
  { code: "F90.0", fa: "اختلال نقص توجه/بیش‌فعالی — نوع بی‌توجه", en: "ADHD, inattentive presentation", chapter: "neurodev", icd11: "6A05.0" },
  { code: "F90.1", fa: "اختلال نقص توجه/بیش‌فعالی — نوع بیش‌فعال-تکانشی", en: "ADHD, hyperactive-impulsive presentation", chapter: "neurodev", icd11: "6A05.1" },
  { code: "F90.2", fa: "اختلال نقص توجه/بیش‌فعالی — نوع ترکیبی", en: "ADHD, combined presentation", chapter: "neurodev", icd11: "6A05.2" },
  { code: "F90.9", fa: "اختلال نقص توجه/بیش‌فعالی — نامشخص", en: "ADHD, unspecified", chapter: "neurodev", icd11: "6A05.Z" },
  { code: "F70", fa: "اختلال هوش خفیف (ناتوانی ذهنی خفیف)", en: "Intellectual disability (mild)", chapter: "neurodev" },
  { code: "F71", fa: "اختلال هوش متوسط", en: "Intellectual disability (moderate)", chapter: "neurodev" },
  { code: "F81.0", fa: "اختلال یادگیری خاص — اختلال در خواندن (دسلکسی)", en: "Specific learning disorder, reading", chapter: "neurodev", icd11: "6A03.0" },
  { code: "F81.2", fa: "اختلال یادگیری خاص — اختلال در ریاضی (دس‌کالکولی)", en: "Specific learning disorder, mathematics", chapter: "neurodev", icd11: "6A03.2" },
  { code: "F95.2", fa: "اختلال تیک ترکیبی و صوتی (سندرم تورت)", en: "Tourette's disorder", chapter: "neurodev" },
  { code: "F98.0", fa: "اختلال بی‌اختیاری ادرار (شب‌ادراری)", en: "Enuresis", chapter: "neurodev" },
  { code: "F98.1", fa: "اختلال بی‌اختیاری مدفوع", en: "Encopresis", chapter: "neurodev" },

  // ─── اسکیزوفرنی و روان‌پریشی ───────────────────────────────────────────
  { code: "F20.9", fa: "اسکیزوفرنی", en: "Schizophrenia", chapter: "psychosis", icd11: "6A20" },
  { code: "F20.0", fa: "اسکیزوفرنی — نوع پارانوئید", en: "Schizophrenia, paranoid type", chapter: "psychosis", icd11: "6A20.0" },
  { code: "F20.81", fa: "اختلال اسکیزوفرنی‌فرم", en: "Schizophreniform disorder", chapter: "psychosis" },
  { code: "F21", fa: "اختلال شخصیت اسکیزوتایپ", en: "Schizotypal personality disorder", chapter: "psychosis", icd11: "6A22" },
  { code: "F22.0", fa: "اختلال توهمی (هذیانی)", en: "Delusional disorder", chapter: "psychosis", icd11: "6A24" },
  { code: "F23", fa: "اختلال روان‌پریشی گذرا", en: "Brief psychotic disorder", chapter: "psychosis", icd11: "6A23" },
  { code: "F25.0", fa: "اختلال اسکیزوافکتیو — نوع دوقطبی", en: "Schizoaffective disorder, bipolar type", chapter: "psychosis", icd11: "6A21" },
  { code: "F25.1", fa: "اختلال اسکیزوافکتیو — نوع افسرده", en: "Schizoaffective disorder, depressive type", chapter: "psychosis", icd11: "6A21" },
  { code: "F29", fa: "روان‌پریشی نامشخص", en: "Unspecified psychosis", chapter: "psychosis" },

  // ─── دوقطبی ────────────────────────────────────────────────────────────
  { code: "F31.0", fa: "اختلال دوقطبی نوع I — دوره هیپومانیا", en: "Bipolar I, hypomanic", chapter: "bipolar", icd11: "6A60.1" },
  { code: "F31.11", fa: "دوقطبی I — شیدایی خفیف", en: "Bipolar I, manic, mild", chapter: "bipolar", icd11: "6A60.0" },
  { code: "F31.12", fa: "دوقطبی I — شیدایی متوسط", en: "Bipolar I, manic, moderate", chapter: "bipolar", icd11: "6A60.0" },
  { code: "F31.13", fa: "دوقطبی I — شیدایی شدید بدون روان‌پریشی", en: "Bipolar I, manic, severe, no psychosis", chapter: "bipolar", icd11: "6A60.0" },
  { code: "F31.2", fa: "دوقطبی I — شیدایی شدید با علائم روان‌پریشی", en: "Bipolar I, manic, severe with psychosis", chapter: "bipolar" },
  { code: "F31.31", fa: "دوقطبی I — افسردگی خفیف", en: "Bipolar I, depressed, mild", chapter: "bipolar", icd11: "6A60.2" },
  { code: "F31.32", fa: "دوقطبی I — افسردگی متوسط", en: "Bipolar I, depressed, moderate", chapter: "bipolar", icd11: "6A60.2" },
  { code: "F31.4", fa: "دوقطبی I — افسردگی شدید بدون روان‌پریشی", en: "Bipolar I, depressed, severe, no psychosis", chapter: "bipolar", icd11: "6A60.2" },
  { code: "F31.5", fa: "دوقطبی I — افسردگی شدید با علائم روان‌پریشی", en: "Bipolar I, depressed, severe with psychosis", chapter: "bipolar" },
  { code: "F31.81", fa: "اختلال دوقطبی نوع II", en: "Bipolar II disorder", chapter: "bipolar", icd11: "6A61" },
  { code: "F31.9", fa: "اختلال دوقطبی نامشخص", en: "Bipolar disorder, unspecified", chapter: "bipolar", icd11: "6A6Z" },
  { code: "F34.0", fa: "اختلال سایکوتیک سیکلوتایمی (سیکلوتیمیا)", en: "Cyclothymic disorder", chapter: "bipolar", icd11: "6A62" },
  { code: "F34.81", fa: "اختلال تنظیم هیجانی مخرب (DMDD)", en: "Disruptive mood dysregulation disorder", chapter: "bipolar" },

  // ─── افسردگی ───────────────────────────────────────────────────────────
  { code: "F32.0", fa: "اختلال افسردگی اساسی — تک‌حالتی، خفیف", en: "MDD, single episode, mild", chapter: "depressive", icd11: "6A70.0" },
  { code: "F32.1", fa: "اختلال افسردگی اساسی — تک‌حالتی، متوسط", en: "MDD, single episode, moderate", chapter: "depressive", icd11: "6A70.1" },
  { code: "F32.2", fa: "اختلال افسردگی اساسی — تک‌حالتی، شدید بدون روان‌پریشی", en: "MDD, single episode, severe, no psychosis", chapter: "depressive", icd11: "6A70.2" },
  { code: "F32.3", fa: "اختلال افسردگی اساسی — تک‌حالتی، شدید با روان‌پریشی", en: "MDD, single episode, severe with psychosis", chapter: "depressive", icd11: "6A70.3" },
  { code: "F32.9", fa: "اختلال افسردگی اساسی — تک‌حالتی، نامشخص", en: "MDD, single episode, unspecified", chapter: "depressive", icd11: "6A70.Z" },
  { code: "F33.0", fa: "اختلال افسردگی اساسی — عودکننده، خفیف", en: "MDD, recurrent, mild", chapter: "depressive", icd11: "6A71.0" },
  { code: "F33.1", fa: "اختلال افسردگی اساسی — عودکننده، متوسط", en: "MDD, recurrent, moderate", chapter: "depressive", icd11: "6A71.1" },
  { code: "F33.2", fa: "اختلال افسردگی اساسی — عودکننده، شدید بدون روان‌پریشی", en: "MDD, recurrent, severe, no psychosis", chapter: "depressive", icd11: "6A71.2" },
  { code: "F33.3", fa: "اختلال افسردگی اساسی — عودکننده، شدید با روان‌پریشی", en: "MDD, recurrent, severe with psychosis", chapter: "depressive", icd11: "6A71.3" },
  { code: "F33.9", fa: "اختلال افسردگی اساسی — عودکننده، نامشخص", en: "MDD, recurrent, unspecified", chapter: "depressive", icd11: "6A71.Z" },
  { code: "F34.1", fa: "اختلال افسردگی مداوم / دیستیمی", en: "Persistent depressive disorder (dysthymia)", chapter: "depressive", icd11: "6A72" },
  { code: "F32.81", fa: "اختلال دیسفوریک پیش از قاعدگی (PMDD)", en: "Premenstrual dysphoric disorder", chapter: "depressive", icd11: "6A84" },

  // ─── اضطراب / وسواس / استرس ───────────────────────────────────────────
  { code: "F41.1", fa: "اختلال اضطراب فراگیر (GAD)", en: "Generalized anxiety disorder", chapter: "anxiety", icd11: "6B00" },
  { code: "F41.0", fa: "اختلال پانیک (هراس‌زدگی)", en: "Panic disorder", chapter: "anxiety", icd11: "6B01" },
  { code: "F40.00", fa: "اختلال ترس از فضای باز (اگورافوبیا)", en: "Agoraphobia", chapter: "anxiety", icd11: "6B02" },
  { code: "F40.10", fa: "اختلال اضطراب اجتماعی (فوبیا اجتماعی)", en: "Social anxiety disorder", chapter: "anxiety", icd11: "6B04" },
  { code: "F40.218", fa: "ترس خاص — حیوانات", en: "Specific phobia, animal", chapter: "anxiety", icd11: "6B03" },
  { code: "F40.228", fa: "ترس خاص — محیط طبیعی", en: "Specific phobia, natural environment", chapter: "anxiety", icd11: "6B03" },
  { code: "F40.230", fa: "ترس خاص — خون/تزریق/جراحت", en: "Specific phobia, blood-injection-injury", chapter: "anxiety", icd11: "6B03" },
  { code: "F40.248", fa: "ترس خاص — موقعیتی", en: "Specific phobia, situational", chapter: "anxiety", icd11: "6B03" },
  { code: "F93.0", fa: "اختلال اضطراب جدایی", en: "Separation anxiety disorder", chapter: "anxiety", icd11: "6B05" },
  { code: "F94.0", fa: "اختلال لالایی انتخابی (آن‌تواندی)", en: "Selective mutism", chapter: "anxiety", icd11: "6B06" },
  { code: "F42.2", fa: "اختلال وسواس فکری-عملی (OCD)", en: "Obsessive-compulsive disorder", chapter: "anxiety", icd11: "6B20" },
  { code: "F42.3", fa: "اختلال انباشته‌گری (اندوخت‌گری اجباری)", en: "Hoarding disorder", chapter: "anxiety", icd11: "6B24" },
  { code: "F63.3", fa: "تریکوتیلومانیا (کندن مو)", en: "Trichotillomania", chapter: "anxiety", icd11: "6B25.0" },
  { code: "F42.4", fa: "اختلال کندن پوست (اگزیکورییشن)", en: "Excoriation (skin-picking) disorder", chapter: "anxiety", icd11: "6B25.1" },
  { code: "F45.22", fa: "اختلال تن‌ریخت‌گسلختی (نارضایتی از بدن — BDD)", en: "Body dysmorphic disorder", chapter: "anxiety", icd11: "6B21" },
  { code: "F43.10", fa: "اختلال استرس پس از سانحه (PTSD)", en: "Posttraumatic stress disorder", chapter: "anxiety", icd11: "6B40" },
  { code: "F43.0", fa: "اختلال استرس حاد (ASD)", en: "Acute stress disorder", chapter: "anxiety", icd11: "6B44" },
  { code: "F43.21", fa: "اختلال سازگاری با خلق افسرده", en: "Adjustment disorder, depressed mood", chapter: "anxiety", icd11: "6B43.0" },
  { code: "F43.22", fa: "اختلال سازگاری با اضطراب", en: "Adjustment disorder, anxiety", chapter: "anxiety", icd11: "6B43.1" },
  { code: "F43.23", fa: "اختلال سازگاری ترکیبی اضطراب و افسردگی", en: "Adjustment disorder, mixed anxiety & depression", chapter: "anxiety", icd11: "6B43.2" },
  { code: "F43.24", fa: "اختلال سازگاری با اختلال سلوک", en: "Adjustment disorder, disturbance of conduct", chapter: "anxiety", icd11: "6B43.3" },
  { code: "F43.25", fa: "اختلال سازگاری ترکیبی هیجان و سلوک", en: "Adjustment disorder, mixed emotions & conduct", chapter: "anxiety", icd11: "6B43.4" },
  { code: "F43.29", fa: "اختلال سازگاری نامشخص", en: "Adjustment disorder, unspecified", chapter: "anxiety", icd11: "6B43.Z" },
  { code: "F43.81", fa: "اختلال سوگ طولانی/پایدار (PGD)", en: "Prolonged grief disorder", chapter: "anxiety", icd11: "6B42" },
  { code: "F54", fa: "عوامل روانی مؤثر بر بیماری جسمی", en: "Psychological factors affecting medical condition", chapter: "anxiety", icd11: "6E40" },

  // ─── تفکیکی ────────────────────────────────────────────────────────────
  { code: "F44.0", fa: "فراموشی تفکیکی با فرار (فیوگ)", en: "Dissociative amnesia with fugue", chapter: "dissociative", icd11: "6B61" },
  { code: "F44.1", fa: "فراموشی تفکیکی بدون فرار", en: "Dissociative amnesia", chapter: "dissociative", icd11: "6B61" },
  { code: "F44.81", fa: "اختلال هویت تفکیکی (DID)", en: "Dissociative identity disorder", chapter: "dissociative", icd11: "6B62" },
  { code: "F44.89", fa: "اختلال شخصیت‌زدایی/واقعیت‌زدایی", en: "Depersonalization/derealization disorder", chapter: "dissociative", icd11: "6B63" },

  // ─── علائم جسمی ────────────────────────────────────────────────────────
  { code: "F45.1", fa: "اختلال علائم جسمی", en: "Somatic symptom disorder", chapter: "somatic" },
  { code: "F45.21", fa: "اختلال اضطراب بیماری (هیپوکندریاسیس)", en: "Illness anxiety disorder", chapter: "somatic", icd11: "6B23" },
  { code: "F44.7", fa: "اختلال عصبی کارکردی (تبدیلی/کانورژن) — علائم مخلوط", en: "Functional neurological symptom disorder (conversion)", chapter: "somatic", icd11: "6B60" },

  // ─── خوردن و خوراک ─────────────────────────────────────────────────────
  { code: "F50.00", fa: "بی‌اشتهایی عصبی — نوع محدودکننده", en: "Anorexia nervosa, restricting", chapter: "feeding", icd11: "6B80.0" },
  { code: "F50.01", fa: "بی‌اشتهایی عصبی — نوع پرخوری/تخلیه", en: "Anorexia nervosa, binge-purge", chapter: "feeding", icd11: "6B80.1" },
  { code: "F50.2", fa: "اختلال پرخوری عصبی (بولیمیا)", en: "Bulimia nervosa", chapter: "feeding", icd11: "6B81" },
  { code: "F50.81", fa: "اختلال پرخوری بی‌اشتهایی (BED)", en: "Binge-eating disorder", chapter: "feeding", icd11: "6B82" },
  { code: "F50.82", fa: "اختلال خوردن اجتنابی-محدود (ARFID)", en: "Avoidant/restrictive food intake disorder", chapter: "feeding", icd11: "6B83" },
  { code: "F98.3", fa: "اختلال پیکا", en: "Pica disorder", chapter: "feeding", icd11: "6B84" },
  { code: "F98.21", fa: "اختلال بازگشت غذا (رومینیشن)", en: "Rumination disorder", chapter: "feeding", icd11: "6B85" },

  // ─── خواب ──────────────────────────────────────────────────────────────
  { code: "F51.01", fa: "اختلال بی‌خوابی", en: "Insomnia disorder", chapter: "sleep", icd11: "7A00" },
  { code: "F51.11", fa: "اختلال بیش‌خوابی (هیپراسومنیا)", en: "Hypersomnolence disorder", chapter: "sleep" },
  { code: "F51.5", fa: "اختلال کابوس", en: "Nightmare disorder", chapter: "sleep" },
  { code: "G47.41", fa: "نارکولپسی", en: "Narcolepsy", chapter: "sleep", icd11: "7A20" },

  // ─── جنسی / جنسیت ──────────────────────────────────────────────────────
  { code: "F52.9", fa: "اختلال عملکرد جنسی نامشخص", en: "Sexual dysfunction, unspecified", chapter: "sexual" },
  { code: "F64.0", fa: "اختلال نارضایتی از هویت جنسیتی", en: "Gender dysphoria", chapter: "sexual", icd11: "HA60" },

  // ─── مخرب / کنترل تکانه ────────────────────────────────────────────────
  { code: "F91.3", fa: "اختلال چالشگری و سرکشی (ODD)", en: "Oppositional defiant disorder", chapter: "disruptive", icd11: "6C90" },
  { code: "F91.1", fa: "اختلال سلوک — شروع در کودکی", en: "Conduct disorder, childhood-onset", chapter: "disruptive", icd11: "6C91.1" },
  { code: "F91.9", fa: "اختلال سلوک نامشخص", en: "Conduct disorder, unspecified", chapter: "disruptive", icd11: "6C91.Z" },
  { code: "F63.0", fa: "اختلال قماربازی", en: "Gambling disorder", chapter: "disruptive" },
  { code: "F63.1", fa: "اختلال آتش‌افروزی (پایرومانیا)", en: "Pyromania", chapter: "disruptive" },
  { code: "F63.2", fa: "اختلال دزدی‌کامگی (کلیپتومانیا)", en: "Kleptomania", chapter: "disruptive" },
  { code: "F63.81", fa: "اختلال انفجار متناوب (IED)", en: "Intermittent explosive disorder", chapter: "disruptive" },

  // ─── مصرف مواد (سطح خفیف / متوسط تا شدید) ─────────────────────────────
  { code: "F10.10", fa: "اختلال مصرف الکل — خفیف", en: "Alcohol use disorder, mild", chapter: "substance" },
  { code: "F10.20", fa: "اختلال مصرف الکل — متوسط تا شدید", en: "Alcohol use disorder, moderate/severe", chapter: "substance" },
  { code: "F11.10", fa: "اختلال مصرف مواد افیونی — خفیف", en: "Opioid use disorder, mild", chapter: "substance" },
  { code: "F11.20", fa: "اختلال مصرف مواد افیونی — متوسط تا شدید", en: "Opioid use disorder, moderate/severe", chapter: "substance" },
  { code: "F12.10", fa: "اختلال مصرف حشیش/ماریجوانا — خفیف", en: "Cannabis use disorder, mild", chapter: "substance" },
  { code: "F12.20", fa: "اختلال مصرف حشیش/ماریجوانا — متوسط تا شدید", en: "Cannabis use disorder, moderate/severe", chapter: "substance" },
  { code: "F13.10", fa: "اختلال مصرف آرام‌بخش/خواب‌آور — خفیف", en: "Sedative use disorder, mild", chapter: "substance" },
  { code: "F13.20", fa: "اختلال مصرف آرام‌بخش/خواب‌آور — متوسط تا شدید", en: "Sedative use disorder, moderate/severe", chapter: "substance" },
  { code: "F14.10", fa: "اختلال مصرف کوکائین — خفیف", en: "Cocaine use disorder, mild", chapter: "substance" },
  { code: "F14.20", fa: "اختلال مصرف کوکائین — متوسط تا شدید", en: "Cocaine use disorder, moderate/severe", chapter: "substance" },
  { code: "F15.10", fa: "اختلال مصرف محرک‌ها (آمفتامین/شیشه) — خفیف", en: "Stimulant use disorder, mild", chapter: "substance" },
  { code: "F15.20", fa: "اختلال مصرف محرک‌ها (آمفتامین/شیشه) — متوسط تا شدید", en: "Stimulant use disorder, moderate/severe", chapter: "substance" },
  { code: "F16.10", fa: "اختلال مصرف مواد توهم‌زا — خفیف", en: "Hallucinogen use disorder, mild", chapter: "substance" },
  { code: "F16.20", fa: "اختلال مصرف مواد توهم‌زا — متوسط تا شدید", en: "Hallucinogen use disorder, moderate/severe", chapter: "substance" },
  { code: "F17.200", fa: "اختلال مصرف نیکوتین (وابستگی به دخانیات)", en: "Tobacco/nicotine use disorder", chapter: "substance" },
  { code: "F19.10", fa: "اختلال مصرف مواد متعدد/سایر — خفیف", en: "Other/Polysubstance use disorder, mild", chapter: "substance" },
  { code: "F19.20", fa: "اختلال مصرف مواد متعدد/سایر — متوسط تا شدید", en: "Other/Polysubstance use disorder, moderate/severe", chapter: "substance" },

  // ─── شناختی-عصبی ────────────────────────────────────────────────────────
  { code: "G31.84", fa: "اختلال شناختی خفیف به علت بیماری آلزایمر", en: "Mild neurocognitive disorder (Alzheimer)", chapter: "neurocognitive" },
  { code: "F02.81", fa: "زوال عقل عمده به علت آلزایمر", en: "Major neurocognitive disorder (Alzheimer)", chapter: "neurocognitive", icd11: "6D80" },
  { code: "F01.50", fa: "زوال عقل عروقی", en: "Vascular dementia", chapter: "neurocognitive", icd11: "6D81" },
  { code: "F06.7", fa: "اختلال شناختی خفیف به علت شرایط پزشکی دیگر", en: "Mild NCD due to another medical condition", chapter: "neurocognitive" },

  // ─── شخصیت ─────────────────────────────────────────────────────────────
  // ICD-11 اختلالات شخصیت را به‌صورت «اختلال شخصیت + حوزه صفت» کدگذاری می‌کند؛
  // نمونهٔ مرزی = الگوی مرزی 6D11.5 و ضداجتماعی = حوزه ضداجتماعی‌گری 6D11.2 (Bach & First, 2018)
  { code: "F60.3", fa: "اختلال شخصیت مرزی (BPD)", en: "Borderline personality disorder", chapter: "personality", icd11: "6D10 + 6D11.5" },
  { code: "F60.2", fa: "اختلال شخصیت ضدانقلاب/ضداجتماعی", en: "Antisocial personality disorder", chapter: "personality", icd11: "6D10 + 6D11.2" },
  { code: "F60.6", fa: "اختلال شخصیت اجتنابی", en: "Avoidant personality disorder", chapter: "personality" },
  { code: "F60.7", fa: "اختلال شخصیت وابسته", en: "Dependent personality disorder", chapter: "personality" },
  { code: "F60.5", fa: "اختلال شخصیت وسواسی-جبری (OCPD)", en: "Obsessive-compulsive personality disorder", chapter: "personality" },
  { code: "F60.4", fa: "اختلال شخصیت نمایشی (هیستریک)", en: "Histrionic personality disorder", chapter: "personality" },
  { code: "F60.81", fa: "اختلال شخصیت خودشیفته", en: "Narcissistic personality disorder", chapter: "personality" },
  { code: "F60.1", fa: "اختلال شخصیت اسکویزوئید", en: "Schizoid personality disorder", chapter: "personality" },
  { code: "F60.0", fa: "اختلال شخصیت پارانوئید", en: "Paranoid personality disorder", chapter: "personality" },
  { code: "F07.0", fa: "تغییر شخصیت به علت شرایط پزشکی دیگر", en: "Personality change due to another medical condition", chapter: "personality" },

  // ─── سایر / نامشخص ──────────────────────────────────────────────────────
  { code: "F99", fa: "اختلال روانی نامشخص", en: "Unspecified mental disorder", chapter: "other" },
  { code: "Z65.4", fa: "مشکل اجتماعی/تاریخی محرک درمان (مانند قربانی جرم)", en: "Social problem (victim of crime)", chapter: "other" },
];

// ─── نرمال‌سازی و جستجو ────────────────────────────────────────────────────

/** نرمال‌سازی متن فارسی برای جستجو: حروف عربی→فارسی، حذف نیم‌فاصله/اِعجام */
export function normalizeFaText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u064A\u0649]/g, "\u06CC") // ي → ی
    .replace(/\u0643/g, "\u06A9") // ك → ک
    .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627") // أ إ آ → ا
    .replace(/\u0629/g, "\u0647") // ة → ه
    .replace(/[\u200C\u200F\u200E\u0640]/g, " ") // نیم‌فاصله → فاصله
    .replace(/[\u064B-\u0652]/g, "") // اعراب
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d).toString())
    .replace(/[\u0660-\u0669]/g, (d) => (d.charCodeAt(0) - 0x0660).toString())
    .replace(/\s+/g, " ")
    .trim();
}

/** جستجوی تشخیص — تطبیق شامل‌وار روی کد، نام فارسی و انگلیسی */
export function searchDiagnoses(q: string, limit = 20): DxEntry[] {
  const needle = normalizeFaText(q);
  if (!needle) return [];
  const terms = needle.split(" ").filter(Boolean);
  const results: { entry: DxEntry; score: number }[] = [];
  for (const d of DIAGNOSES) {
    const code = d.code.toLowerCase();
    const icd11 = (d.icd11 ?? "").toLowerCase().replace(/\s+/g, "");
    const fa = normalizeFaText(d.fa);
    const en = normalizeFaText(d.en);
    let score = 0;
    let codeMatched = false;
    // تطبیق کد ICD-10-CM (فوری‌ترین)
    if (code.startsWith(needle.replace(/\s+/g, ""))) {
      score += 100;
      codeMatched = true;
    } else if (code.includes(needle.replace(/\s+/g, ""))) {
      score += 50;
      codeMatched = true;
    }
    // تطبیق کد ICD-11 (مثل 6A70 یا 6D11.5)
    if (icd11 && icd11.includes(needle.replace(/\s+/g, ""))) {
      score += 60;
      codeMatched = true;
    }
    // تطبیق واژه‌ها در نام فارسی/انگلیسی
    let matchedAll = true;
    for (const t of terms) {
      const inFa = fa.includes(t);
      const inEn = en.includes(t);
      if (inFa) score += inFa && fa.startsWith(t) ? 12 : 8;
      if (inEn) score += 5;
      if (!inFa && !inEn) matchedAll = false;
    }
    if (score > 0 && (codeMatched || matchedAll)) results.push({ entry: d, score });
  }
  results.sort((a, b) => b.score - a.score || a.entry.code.localeCompare(b.entry.code));
  return results.slice(0, limit).map((r) => r.entry);
}

/** یافتن تشخیص از روی کد (برای بازخوانی دقیق) */
export function findDxByCode(code: string): DxEntry | null {
  return DIAGNOSES.find((d) => d.code === code) ?? null;
}
