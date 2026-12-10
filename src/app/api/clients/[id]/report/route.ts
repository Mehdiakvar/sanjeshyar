import { NextRequest, NextResponse } from "next/server";
import { getCurrentTherapist } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { baseUrlFromRequest } from "@/lib/sms";
import { jDate } from "@/lib/jalali";

/**
 * GET /api/clients/{id}/report — تولید PDF گزارش (۷.۳ و ۷.۴ PRD؛ نقطه پایانی ۱۰.۱)
 * با Chrome headless (puppeteer-core) همان صفحه گزارش را به PDF تبدیل می‌کند.
 * پارامترها: type=supervision|client ، anon=0|1 ، format=pdf (پیش‌فرض)
 * اگر Chrome در دسترس نباشد → 503 با پیام روشن؛ کاربر دکمه چاپ مرورگر را دارد.
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });

  const { id } = await ctx.params;
  const sp = req.nextUrl.searchParams;
  const type = sp.get("type") === "client" ? "client" : "supervision";
  const anon = type === "supervision" ? sp.get("anon") !== "0" : sp.get("anon") === "1";

  // دسترسی فقط به مراجع خود درمانگر (AC5)
  const { prisma } = await import("@/lib/db");
  const client = await prisma.client.findFirst({
    where: { id, therapistId: t.id, status: { not: "erased" } },
    select: { pseudonymCode: true },
  });
  if (!client) return NextResponse.json({ error: "مراجع یافت نشد" }, { status: 404 });

  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "report_export",
    entity: "Client",
    entityId: id,
    ip: null,
    meta: { type, anon, format: "pdf" },
  });

  const target = `${baseUrlFromRequest(req)}/clients/${id}/report?type=${type}&anon=${anon ? 1 : 0}`;

  const puppeteer = await import("puppeteer-core").catch(() => null);
  if (!puppeteer) {
    return NextResponse.json(
      { error: "ماژول تولید PDF نصب نیست؛ از دکمه چاپ مرورگر استفاده کنید." },
      { status: 503 }
    );
  }
  const fs = await import("fs").then((m) => m.default ?? m);

  // یافتن Chrome (ترتیب: متغیر محیطی → کش playwright → مسیرهای استاندارد)
  const candidates = [
    process.env.CHROME_PATH,
    `${process.env.HOME}/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome`,
    `${process.env.HOME}/.cache/ms-playwright/chromium-1200/chrome-linux/chrome`,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].filter(Boolean) as string[];
  const chromePath = candidates.find((p) => {
    try {
      return fs.existsSync(p) && fs.accessSync(p, fs.constants.X_OK) === undefined;
    } catch {
      return false;
    }
  });
  if (!chromePath) {
    return NextResponse.json(
      { error: "مرورگر headless یافت نشد؛ از دکمه چاپ مرورگر استفاده کنید." },
      { status: 503 }
    );
  }

  // کوکی نشست درمانگر را به مرورگر منتقل می‌کنیم
  const cookieHeader = req.headers.get("cookie") ?? "";
  const sessionCookie = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith("mbc_session="));

  let browser = null;
  try {
    browser = await puppeteer.default.launch({
      executablePath: chromePath,
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
      headless: true,
    });
    const page = await browser.newPage();
    if (sessionCookie) {
      await page.setCookie({
        name: "mbc_session",
        value: sessionCookie.slice("mbc_session=".length),
        url: baseUrlFromRequest(req),
      });
    }
    await page.goto(target, { waitUntil: "networkidle0", timeout: 60000 });
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: "10mm", bottom: "12mm", left: "8mm", right: "8mm" },
    });

    const res = new NextResponse(pdf as never, {
      headers: {
        "content-type": "application/pdf",
        // نام فایل فارسی + تاریخ شمسی
        "content-disposition": `inline; filename="sanjeshyar-report.pdf"; filename*=UTF-8''${encodeURIComponent(
          `گزارش-سنجشیار-${client.pseudonymCode}-${jDate(new Date()).replace(/\//g, "-")}.pdf`
        )}`,
        "cache-control": "no-store",
      },
    });
    return res;
  } catch (e) {
    console.error("PDF export failed:", e);
    return NextResponse.json(
      { error: "تولید PDF با خطا مواجه شد؛ از دکمه چاپ مرورگر استفاده کنید." },
      { status: 503 }
    );
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}
