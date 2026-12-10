/**
 * بارگذاری/به‌روزرسانی آزمون‌های کتابخانه — فقط موجودیت Instrument را تغییر می‌دهد.
 * برخلاف seed.ts هیچ درمانگر/مراجعی پاک یا ساخته نمی‌شود؛ برای استقرار فاز ۱ امن است.
 * اجرا: npx tsx scripts/seed-instruments.ts
 */
import { prisma } from "../src/lib/db";
import { SEED_INSTRUMENTS } from "../src/lib/instruments-data";

async function main() {
  console.log("به‌روزرسانی کتابخانه آزمون‌ها…");
  let created = 0;
  let updated = 0;

  for (const si of SEED_INSTRUMENTS) {
    const existing = await prisma.instrument.findUnique({ where: { code: si.code } });
    if (existing) {
      await prisma.instrument.update({
        where: { id: existing.id },
        data: {
          titleFa: si.titleFa,
          introFa: si.introFa,
          category: si.category,
          direction: si.direction,
          estMinutes: si.estMinutes,
          scoringRule: si.scoringRule as never,
          interpretationRule: si.interpretationRule as never,
          licenseStatus: si.licenseStatus,
          licenseNotes: si.licenseNotes,
          active: si.active ?? true,
        },
      });
      updated += 1;
      continue;
    }
    await prisma.instrument.create({
      data: {
        code: si.code,
        titleFa: si.titleFa,
        introFa: si.introFa,
        category: si.category,
        type: si.type,
        direction: si.direction,
        numItems: si.items.length,
        estMinutes: si.estMinutes,
        scoringRule: si.scoringRule as never,
        interpretationRule: si.interpretationRule as never,
        licenseStatus: si.licenseStatus,
        licenseNotes: si.licenseNotes,
        active: si.active ?? true,
        version: 1,
        ...(si.items.length > 0
          ? {
              items: {
                create: si.items.map((it) => ({
                  order: it.order,
                  textFa: it.textFa,
                  responseType: it.responseType,
                  optionsJson: it.options as never,
                  reverseScored: it.reverseScored ?? false,
                  safetyFlag: it.safetyFlag ?? false,
                })),
              },
            }
          : {}),
      },
    });
    created += 1;
  }

  console.log(`پایان — ${created} آزمون جدید، ${updated} آزمون به‌روزرسانی شد.`);
  const all = await prisma.instrument.findMany({ select: { code: true, active: true } });
  for (const i of all) {
    console.log(`  ${i.active ? "فعال" : "قفل "} — ${i.code}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
