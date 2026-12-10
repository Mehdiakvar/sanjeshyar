# سنجش‌یار (Sanjeshyar)

سیستم مراقبت مبتنی بر سنجش (MBC) برای روان‌درمانان مستقل — کاملاً فارسی و راست‌به‌چپ، با تقویم شمسی.

جریان کار: ارسال دوره‌ای مقیاس‌ها (PHQ-9، GAD-7، SRS) با لینک یک‌بارمصرف → رضایت آگاهانه اجباری → نمره‌گذاری خودکار + شاخص تغییر قابل‌اعتماد (RCI) → نمودار روند → هشدارهای بدترشدن / توقف پیشرفت / ریسک ترک / ایمنی → گزارش PDF (سوپرویژن/ارجاع، با ناشناس‌سازی).

## توسعه محلی

```bash
npm install
cp .env.example .env          # SQLite توسعه
npm run db:push
npm run db:seed               # داده‌های نمایشی (درمانگر ۰۹۱۲۰۰۰۰۰۰۰)
npm run dev                   # http://localhost:3000
```

تست‌ها (سرور باید روشن باشد):

```bash
node scripts/test-flow.mjs    # معیارهای پذیرش AC1–AC7 (فاز ۰)
node scripts/test-phase1.mjs  # عمق بالینی فاز ۱ (RCI، هشدارها، مجوزها، PDF)
```

## استقرار (Render)

راهنمای کامل گام‌به‌گام فارسی: [DEPLOY-fa.md](./DEPLOY-fa.md)

- محیط عملیاتی روی PostgreSQL اجرا می‌شود؛ اسکریپت `scripts/render-build.sh` در زمان Build این تبدیل را انجام می‌دهد.
- تنظیمات زیرساخت در `render.yaml` (Blueprint).

## ساختار کلیدی

| مسیر | توضیح |
| --- | --- |
| `src/app/api/health` | سلامت سرویس و دیتابیس (برای Render) |
| `src/lib/scoring.ts` | نمره‌گذاری، باند شدت، RCI |
| `src/lib/alerts.ts` | موتور هشدارهای چهارگانه |
| `src/lib/crypto.ts` | رمزنگاری AES-256-GCM شماره‌ها، توکن‌ها |
| `src/lib/jalali.ts` | تبدیل و نمایش تاریخ شمسی |
| `scripts/seed.ts` | داده‌های نمایشی |
