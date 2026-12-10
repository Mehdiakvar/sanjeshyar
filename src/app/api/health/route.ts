import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * GET /api/health — سنجش سلامت سرویس برای Render و پایش.
 * عمومی است (بدون احراز هویت) و هیچ داده حساسی برنمی‌گرداند؛ فقط دسترسی به دیتابیس را چک می‌کند.
 */
export async function GET() {
  try {
    const { prisma } = await import("@/lib/db");
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ ok: true, db: "up" });
  } catch {
    return NextResponse.json({ ok: false, db: "down" }, { status: 503 });
  }
}
