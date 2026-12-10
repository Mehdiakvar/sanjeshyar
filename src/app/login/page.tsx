import { redirect } from "next/navigation";
import { getCurrentTherapist } from "@/lib/session";
import AuthLanding from "@/components/AuthLanding";

export const metadata = { title: "ورود درمانگر" };

export default async function LoginPage() {
  const t = await getCurrentTherapist();
  if (t) redirect(t.fullName && t.termsAcceptedAt ? "/caseload" : "/onboarding");
  return <AuthLanding />;
}
