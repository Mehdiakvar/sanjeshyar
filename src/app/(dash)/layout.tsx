import { redirect } from "next/navigation";
import { getCurrentTherapist } from "@/lib/session";
import { prisma } from "@/lib/db";
import Nav from "@/components/Nav";
import { DISCLAIMER_TEXT } from "@/lib/constants";

/** چیدمان داشبورد درمانگر — نیازمند نشست و پروفایل کامل */
export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const t = await getCurrentTherapist();
  if (!t) redirect("/login");
  if (!t.fullName || !t.termsAcceptedAt) redirect("/onboarding");

  const alertCount = await prisma.alert.count({
    where: { client: { therapistId: t.id }, status: "open" },
  });

  return (
    <div className="min-h-dvh">
      <Nav
        name={t.fullName ?? ""}
        specialty={t.specialty ?? ""}
        alertCount={alertCount}
        devSms={process.env.SMS_PROVIDER === "console"}
      />
      <main className="mx-auto max-w-7xl px-4 py-6 print:max-w-none print:px-0 print:py-0">{children}</main>
      <footer className="mx-auto max-w-7xl px-4 pb-8 pt-2 text-center text-xs leading-6 text-slate-400 print:hidden">
        {DISCLAIMER_TEXT}
      </footer>
    </div>
  );
}
