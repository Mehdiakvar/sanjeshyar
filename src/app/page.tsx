import { redirect } from "next/navigation";
import { getCurrentTherapist } from "@/lib/session";
import AuthLanding from "@/components/AuthLanding";

export const metadata = { title: "ورود درمانگر" };

/**
 * ریشه سامانه: درمانگرِ واردشده به داشبورد می‌رود؛
 * کاربر مهمان همان لندینگ ورود را بدون ریدایرکت می‌بیند.
 */
export default async function Home() {
  const t = await getCurrentTherapist();
  if (t) {
    if (!t.fullName || !t.termsAcceptedAt) redirect("/onboarding");
    redirect("/caseload");
  }
  return <AuthLanding />;
}
