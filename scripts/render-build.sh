#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# اسکریپت Build سنجش‌یار برای Render
# توسعه روی SQLite انجام می‌شود؛ محیط عملیاتی (Render) روی PostgreSQL اجرا می‌شود.
# Prisma فایل schema را می‌خواند؛ پس provider را قبل از تولید کلاینت تعویض
# می‌کنیم (کد اپلیکیشن کاملاً یکسان است — Prisma تفاوت دیتابیس را جذب می‌کند).
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

echo "== sanjeshyar build (Render) =="

# نصب وابستگی‌ها (شامل devDependencies — برای typescript و prisma CLI لازم است)
npm install --include=dev

# تعویض SQLite → PostgreSQL فقط در همین محیط build
# (خط داخل datasource با تورفتگی است؛ الگو بدون انکرا تا تورفتگی فرقی نکند)
sed -i 's/provider = "sqlite"/provider = "postgresql"/' prisma/schema.prisma
grep -q 'provider = "postgresql"' prisma/schema.prisma \
  || { echo "ERROR: provider swap failed"; exit 1; }

# تولید کلاینت Prisma با موتور PostgreSQL
npx prisma generate

# همگام‌سازی جداول با دیتابیس عملیاتی PostgreSQL در همان زمان build
# (پلن رایگانِ Render دستور preDeployCommand را اجرا نمی‌کند؛ به همین دلیل
#  این کار اینجا انجام می‌شود. دستور idempotent است: فقط جدول‌های جدید
#  اضافه/تغییر می‌کند و داده‌های موجود حفظ می‌شوند.)
if [ -n "${SANJESHYAR_DATABASE_URL:-}" ]; then
  echo "== prisma db push (schema sync در build) =="
  npx prisma db push --skip-generate
else
  echo "WARN: SANJESHYAR_DATABASE_URL تنظیم نشده — از db push صرف‌نظر شد"
fi

# ساخت نسخه عملیاتی Next.js
npx next build

echo "== build done =="
