import { redirect } from "next/navigation";
import { resolvePublicAssessment } from "@/lib/assessment";
import { prisma } from "@/lib/db";
import AssessFlow, { type PublicItem } from "@/components/AssessFlow";
import SwRegister from "@/components/SwRegister";
import { APP_NAME, CONSENT_ACCEPT_LABEL, CONSENT_TEXT, CONSENT_TEXT_VERSION } from "@/lib/constants";

export const metadata = { title: "فرم سنجش" };

function CenterCard({ title, body }: { title: string; body: string }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-lg">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-700 text-xl font-black text-white">
          س
        </div>
        <h1 className="text-lg font-black text-slate-900">{title}</h1>
        <p className="mt-2 text-sm leading-7 text-slate-600">{body}</p>
      </div>
    </main>
  );
}

export default async function AssessPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const res = await resolvePublicAssessment(token);

  if (res.state === "not_found") {
    return (
      <CenterCard
        title="فرم یافت نشد"
        body="این لینک معتبر نیست یا حذف شده است. اگر فکر می‌کنید اشتباهی رخ داده، با درمانگر خود تماس بگیرید."
      />
    );
  }
  if (res.state === "redirect") {
    redirect(`/assess/${res.token}`);
  }
  if (res.state === "already_completed") {
    return (
      <CenterCard
        title="همه فرم‌ها ثبت شده است"
        body="از وقت و همراهی شما سپاسگزاریم. پاسخ‌های شما نزد درمانگرتان ثبت شد و در جلسه بعدی مرور می‌شود."
      />
    );
  }
  if (res.state === "expired") {
    return (
      <CenterCard
        title="زمان اعتبار لینک به پایان رسیده است"
        body={`برای دریافت لینک جدید با درمانگر خود تماس بگیرید تا فرم دوباره برای شما ارسال شود. (${APP_NAME})`}
      />
    );
  }

  const a = res.assessment;
  const bundleRemaining = a.bundleKey
    ? await prisma.assessment.count({
        where: { bundleKey: a.bundleKey, status: { in: ["sent", "opened"] }, id: { not: a.id } },
      })
    : 0;

  const items: PublicItem[] = a.instrument.items.map((it) => ({
    id: it.id,
    order: it.order,
    textFa: it.textFa,
    responseType: it.responseType,
    options: it.optionsJson as PublicItem["options"],
  }));

  return (
    <main className="min-h-dvh bg-slate-50 pb-10">
      <SwRegister />
      <header className="border-b border-slate-200 bg-white/90 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-700 font-black text-white">س</span>
            <span className="font-black text-slate-800">{APP_NAME}</span>
          </div>
          <span className="text-xs text-slate-400">صفحه امن مراجع</span>
        </div>
      </header>

      <AssessFlow
        token={token}
        instrument={{
          titleFa: a.instrument.titleFa,
          introFa: a.instrument.introFa,
          code: a.instrument.code,
          estMinutes: a.instrument.estMinutes,
        }}
        items={items}
        requireDob={a.client.requireDobCheck && Boolean(a.client.dob)}
        hasConsent={res.hasConsent}
        bundleRemaining={bundleRemaining}
        consentText={CONSENT_TEXT}
        acceptLabel={CONSENT_ACCEPT_LABEL}
        consentVersion={CONSENT_TEXT_VERSION}
      />
    </main>
  );
}
