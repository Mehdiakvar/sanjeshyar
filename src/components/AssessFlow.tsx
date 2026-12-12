"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import JalaliDateInput from "@/components/JalaliDateInput";
import { faNum } from "@/lib/fa";
import {
  clearDraft,
  clearPending,
  getPending,
  loadDraft,
  queuePending,
  saveDraft,
} from "@/lib/offline";

export type PublicItem = {
  id: string;
  order: number;
  textFa: string;
  responseType: string;
  options:
    | { type: "likert"; labels: string[]; values: number[] }
    | { type: "range"; min: number; max: number; lowLabel: string; highLabel: string };
};

type Props = {
  token: string;
  instrument: { titleFa: string; introFa: string; code: string; estMinutes: number };
  items: PublicItem[];
  requireDob: boolean;
  hasConsent: boolean;
  bundleRemaining: number;
  consentText: string;
  acceptLabel: string;
  consentVersion: string;
};

/**
 * جریان عمومی مراجع: احراز سبک (DOB) ← گیت رضایت (AC6) ← فرم ← ثبت + پروتکل ایمنی (AC3)
 * آفلاین‌مقاوم (۹.۳): پاسخ‌ها موقت ذخیره می‌شوند و با اتصال خودکار ارسال می‌گردند.
 */
export default function AssessFlow(props: Props) {
  const router = useRouter();
  const [step, setStep] = useState<"dob" | "consent" | "form" | "done" | "safety" | "queued">(
    props.requireDob ? "dob" : props.hasConsent ? "form" : "consent"
  );
  const [dob, setDob] = useState<{ jy: number; jm: number; jd: number } | null>(null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [support, setSupport] = useState<{ title: string; message: string } | null>(null);
  const [nextToken, setNextToken] = useState<string | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const flushingRef = useRef(false);

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const allAnswered = answeredCount === props.items.length;
  const likertItems = props.items.filter((i) => i.options.type === "likert").length;
  const rangeItems = props.items.length - likertItems;

  /**
   * پس از پاسخ، پرسش بی‌پاسخ بعدی به مرکز صفحه اسکرول می‌شود —
   * رفع باگ پوشش گزینه‌ها زیر نوار چسبان در اسکرول میانی (بازبینی مرحله ۱: A-1)
   * و تسریع طبیعی تکمیل فرم. منطق ثبت پاسخ بی‌تغییر است.
   */
  const answer = useCallback(
    (itemId: string, value: number) => {
      setAnswers((a) => {
        const next = { ...a, [itemId]: value };
        const remaining = props.items.find((i) => next[i.id] === undefined);
        if (remaining) {
          requestAnimationFrame(() => {
            document
              .getElementById(`q-${remaining.id}`)
              ?.scrollIntoView({ behavior: "smooth", block: "center" });
          });
        }
        return next;
      });
    },
    [props.items]
  );

  // ── آفلاین ۱: بازیابی پاسخ‌های ذخیره‌شده هنگام ورود به فرم
  useEffect(() => {
    if (step !== "form") return;
    const draft = loadDraft(props.token);
    if (draft) {
      setAnswers((prev) => {
        const merged = { ...prev };
        for (const [k, v] of Object.entries(draft)) {
          if (props.items.some((i) => i.id === k)) merged[k] = v;
        }
        return merged;
      });
      setDraftRestored(true);
    }
    // اگر قبلاً ثبت آفلاین در صف است، مستقیم به حالت «در انتظار اتصال» برو
    const pending = getPending(props.token);
    if (pending) setStep("queued");
  }, [step, props.token, props.items]);

  // ── آفلاین ۲: ذخیره موقت هر پاسخ
  useEffect(() => {
    if (step !== "form") return;
    if (Object.keys(answers).length > 0) saveDraft(props.token, answers);
  }, [answers, step, props.token]);

  /** ارسال پاسخ‌ها به سرور — مشترک بین ثبت دستی و صف آفلاین */
  const postAnswers = useCallback(
    async (payload: { itemId: string; value: number }[]) => {
      const res = await fetch(`/api/assess/${props.token}/responses`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ answers: payload }),
      });
      const data = await res.json();
      return { ok: res.ok, status: res.status, data } as const;
    },
    [props.token]
  );

  /** پس از ثبت موفق: پروتکل ایمنی/فرم بعدی/پایان + پاک‌سازی آفلاین */
  const afterSuccessfulSubmit = useCallback(
    (data: Record<string, unknown>) => {
      clearDraft(props.token);
      clearPending(props.token);
      setNextToken((data.nextToken as string | undefined) ?? null);
      if (data.safetyTriggered && data.supportMessage) {
        setSupport({ title: (data.supportTitle as string) ?? "پیام حمایتی", message: data.supportMessage as string });
        setStep("safety");
        return;
      }
      if (data.nextToken) {
        router.replace(`/assess/${data.nextToken}`);
        return;
      }
      setStep("done");
    },
    [props.token, router]
  );

  // ── آفلاین ۳: صف ارسال خودکار هنگام اتصال
  const flushPending = useCallback(async () => {
    if (flushingRef.current) return;
    const pending = getPending(props.token);
    if (!pending) return;
    flushingRef.current = true;
    setError(null);
    setLoading(true);
    try {
      const { ok, status, data } = await postAnswers(pending.answers);
      if (ok) {
        afterSuccessfulSubmit(data as Record<string, unknown>);
      } else if (status === 410 || status === 404 || status === 403) {
        // فرم منقضی/ثبت‌شده یا رضایت رد شده — صف پاک شود
        clearPending(props.token);
        clearDraft(props.token);
        setError((data as { error?: string }).error ?? "این فرم دیگر قابل ثبت نیست.");
        setStep("form");
      } else {
        setError((data as { error?: string }).error ?? "ارسال پاسخ‌های ذخیره‌شده ناموفق بود؛ دوباره تلاش می‌شود.");
      }
    } catch {
      // همچنان بدون اینترنت — در صف می‌ماند
    } finally {
      flushingRef.current = false;
      setLoading(false);
    }
  }, [props.token, postAnswers, afterSuccessfulSubmit]);

  useEffect(() => {
    const onOnline = () => {
      void flushPending();
    };
    window.addEventListener("online", onOnline);
    // تلاش اولیه هنگام بارگذاری صفحه (ممکن است اتصال برگرشته باشد)
    void flushPending();
    return () => window.removeEventListener("online", onOnline);
  }, [flushPending]);

  async function verifyDob() {
    if (!dob) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/assess/${props.token}/verify-dob`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(dob),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "تاریخ واردشده تأیید نشد");
        return;
      }
      setStep(props.hasConsent ? "form" : "consent");
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  async function acceptConsent() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/assess/${props.token}/consent`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? "ثبت رضایت ناموفق بود");
        return;
      }
      setStep("form");
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  }

  async function submit() {
    setError(null);
    setLoading(true);
    const payload = Object.entries(answers).map(([itemId, value]) => ({ itemId, value }));
    try {
      const { ok, status, data } = await postAnswers(payload);
      if (!ok) {
        if (status === 410 || status === 404) {
          // خطای قطعی سرور (نه خطای شبکه) — صف آفلاین پاک شود
          clearPending(props.token);
          clearDraft(props.token);
        }
        setError((data as { error?: string }).error ?? "ثبت پاسخ‌ها ناموفق بود");
        return;
      }
      afterSuccessfulSubmit(data as Record<string, unknown>);
    } catch {
      // خطای شبکه = قطع اینترنت → پاسخ‌ها در صف آفلاین ذخیره می‌شود (۹.۳)
      queuePending(props.token, answers);
      setStep("queued");
    } finally {
      setLoading(false);
    }
  }

  function goNext() {
    if (nextToken) {
      router.replace(`/assess/${nextToken}`);
      return;
    }
    setStep("done");
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pt-6">
      {/* ─── گام ۱: احراز سبک با تاریخ تولد ─── */}
      {step === "dob" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-lg font-black text-slate-900">تأیید هویت سبک</h1>
          <p className="mt-2 text-sm leading-7 text-slate-600">
            برای اطمینان از این‌که فرم به خودتان رسیده، لطفاً تاریخ تولد خود را وارد کنید.
          </p>
          <div className="mt-4">
            <JalaliDateInput value={dob} onChange={(v) => setDob(v)} />
          </div>
          {error && <ErrorBox text={error} />}
          <button
            onClick={verifyDob}
            disabled={!dob || loading}
            className="mt-5 w-full rounded-xl bg-cyan-700 py-3 font-bold text-white transition hover:bg-cyan-800 disabled:opacity-40"
          >
            {loading ? "در حال بررسی…" : "ادامه"}
          </button>
        </div>
      )}

      {/* ─── گام ۲: رضایت آگاهانه (گیت اجباری AC6) ─── */}
      {step === "consent" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-lg font-black text-slate-900">رضایت آگاهانه</h1>
          <p className="mt-1 text-xs text-slate-400">نسخه متن: {props.consentVersion}</p>
          <div className="mt-4 max-h-72 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-7 text-slate-700">
            {props.consentText}
          </div>
          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={consentChecked}
              onChange={(e) => setConsentChecked(e.target.checked)}
              className="mt-1 h-5 w-5 accent-cyan-700"
            />
            <span className="text-sm leading-6 text-slate-700">{props.acceptLabel}</span>
          </label>
          {error && <ErrorBox text={error} />}
          <button
            onClick={acceptConsent}
            disabled={!consentChecked || loading}
            className="mt-4 w-full rounded-xl bg-cyan-700 py-3 font-bold text-white transition hover:bg-cyan-800 disabled:opacity-40"
          >
            {loading ? "در حال ثبت…" : "می‌پذیرم و ادامه می‌دهم"}
          </button>
          <p className="mt-3 text-center text-xs text-slate-400">
            بدون ثبت رضایت، هیچ پرسش بالینی برای شما نمایش داده نمی‌شود.
          </p>
        </div>
      )}

      {/* ─── گام ۳: فرم سنجش ─── */}
      {step === "form" && (
        <div className="space-y-4 pb-32">
          <div className="rounded-2xl border border-cyan-200 bg-cyan-50 p-4 text-sm leading-7 text-cyan-900">
            <p className="font-black">{props.instrument.titleFa}</p>
            <p className="mt-1">{props.instrument.introFa}</p>
            <p className="mt-2 text-xs text-cyan-700">
              {faNum(props.items.length)} پرسش — حدود {faNum(props.instrument.estMinutes)} دقیقه
              {props.bundleRemaining > 0 &&
                ` — پس از این فرم، ${faNum(props.bundleRemaining)} فرم دیگر نیز در همین لینک به‌ترتیب نمایش داده می‌شود`}
            </p>
          </div>

          {/* اطمینان‌بخشی ذخیرهٔ خودکار — ثابت و بالای فرم (از نوار چسبان خارج شد) */}
          <p className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs leading-6 text-slate-500">
            <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
            پاسخ‌های شما همان لحظه روی همین دستگاه ذخیره می‌شود؛ اگر اینترنت قطع شد، با وصل‌شدن خودکار ارسال می‌گردد.
          </p>

          {draftRestored && (
            <div className="rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-2 text-xs leading-6 text-cyan-800">
              پاسخ‌های ذخیره‌شده قبلی شما بازیابی شد؛ می‌توانید ادامه دهید یا تغییرشان دهید.
            </div>
          )}

          {props.items.map((item) => {
            const answered = answers[item.id] !== undefined;
            return (
            <div
              key={item.id}
              id={`q-${item.id}`}
              className={`scroll-mt-6 rounded-2xl border bg-white p-4 shadow-sm transition ${
                answered ? "border-cyan-200 bg-cyan-50/40" : "border-slate-200"
              }`}
            >
              <div className="flex items-start gap-2">
                <p className="flex-1 font-bold leading-7 text-slate-800">
                  <span className="ms-1 text-cyan-700">{faNum(item.order)}.</span> {item.textFa}
                </p>
                {answered && (
                  <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-700 text-[11px] font-black text-white">
                    ✓
                  </span>
                )}
              </div>
              {item.options.type === "likert" ? (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {item.options.labels.map((label, idx) => {
                    const value = item.options.type === "likert" ? item.options.values[idx]! : 0;
                    const checked = answers[item.id] === value;
                    return (
                      <button
                        key={label}
                        onClick={() => answer(item.id, value)}
                        aria-pressed={checked}
                        className={`flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl border px-3 py-3 text-sm font-bold transition active:scale-[.98] ${
                          checked
                            ? "border-cyan-700 bg-cyan-700 text-white shadow"
                            : "border-slate-200 bg-white text-slate-600 hover:border-cyan-300 hover:bg-cyan-50"
                        }`}
                      >
                        {checked && <span className="text-xs">✓</span>}
                        {label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4">
                  <input
                    type="range"
                    className="srs-range w-full"
                    min={item.options.min}
                    max={item.options.max}
                    step={1}
                    dir="ltr"
                    value={answers[item.id] ?? 5}
                    onChange={(e) => answer(item.id, Number(e.target.value))}
                  />
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{item.options.lowLabel}</span>
                    <span className="rounded-full bg-cyan-100 px-2.5 py-1 font-black text-cyan-800">
                      انتخاب شما: {faNum(answers[item.id] ?? 5)} از {faNum(item.options.max)}
                    </span>
                    <span>{item.options.highLabel}</span>
                  </div>
                </div>
              )}
            </div>
            );
          })}

          {/* نوار چسبان تک‌ردیفه — بدون پوشاندن گزینه‌ها (بازبینی مرحله ۱: A-1) */}
          <div className="sticky bottom-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur">
            <div className="flex items-center gap-3">
              <div className="h-3 min-w-16 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-cyan-600 transition-all"
                  style={{ width: `${(answeredCount / props.items.length) * 100}%` }}
                />
              </div>
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-black text-slate-600">
                {faNum(Math.round((answeredCount / props.items.length) * 100))}٪
              </span>
              <span className="shrink-0 text-xs font-bold text-slate-500">
                {faNum(answeredCount)} از {faNum(props.items.length)}
              </span>
              <button
                onClick={submit}
                disabled={!allAnswered || loading}
                className="ms-auto shrink-0 rounded-xl bg-cyan-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading ? "در حال ثبت…" : "ثبت پاسخ‌ها"}
              </button>
            </div>
          </div>
          {error && <ErrorBox text={error} />}
          {rangeItems > 0 && likertItems === 0 && (
            <p className="text-center text-xs text-slate-400">
              برای هر جمله، میزان موافقت خود را روی نوار انتخاب کنید.
            </p>
          )}
        </div>
      )}

      {/* ── صف آفلاین: پاسخ‌ها ذخیره شد و با اتصال ارسال می‌شود (۹.۳) ── */}
      {step === "queued" && (
        <div className="space-y-4">
          <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5">
            <h2 className="text-lg font-black text-amber-900">اتصال برقرار نشد — پاسخ‌های شما ذخیره شد</h2>
            <p className="mt-3 text-sm leading-8 text-amber-900">
              پاسخ‌های {faNum(props.items.length)} پرسش به‌صورت امن روی همین دستگاه نگهداری می‌شود و به‌محض
              وصل‌شدن اینترنت، خودکار برای درمانگرتان ارسال می‌شود. نیازی به کار اضافه ندارید؛ این صفحه را
              می‌توانید باز نگه دارید یا بعداً (تا زمان اعتبار لینک) دوباره باز کنید.
            </p>
            <p className="mt-2 text-xs text-amber-700">
              اگر دوباره به اینترنت وصل شده‌اید، دکمه زیر را بزنید تا همین حالا ارسال شود.
            </p>
          </div>
          {error && <ErrorBox text={error} />}
          <button
            onClick={() => void flushPending()}
            disabled={loading}
            className="w-full rounded-xl bg-cyan-700 py-3 font-bold text-white transition hover:bg-cyan-800 disabled:opacity-40"
          >
            {loading ? "در حال ارسال…" : "اتصال برگشته — همین حالا ارسال کن"}
          </button>
        </div>
      )}

      {/* ─── پروتکل ایمنی (AC3): پیام حمایتی فوری ─── */}
      {step === "safety" && support && (
        <div className="space-y-4">
          <div className="rounded-2xl border-2 border-red-300 bg-red-50 p-5">
            <h2 className="text-lg font-black text-red-800">{support.title}</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-8 text-red-900">{support.message}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-7 text-slate-600">
            پاسخ‌های شما ثبت شد و درمانگرتان مطلع شد. اگر فرم دیگری برای شما ارسال شده باشد، می‌توانید ادامه دهید؛
            در غیر این صورت همین‌جا پایان می‌دهیم.
          </div>
          <button
            onClick={goNext}
            className="w-full rounded-xl bg-cyan-700 py-3 font-bold text-white transition hover:bg-cyan-800"
          >
            {nextToken ? "ادامه به فرم بعدی" : "پایان"}
          </button>
        </div>
      )}

      {/* ─── پایان ─── */}
      {step === "done" && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-2xl text-white">
            ✓
          </div>
          <h1 className="text-lg font-black text-emerald-900">با سپاس از همراهی شما</h1>
          <p className="mt-2 text-sm leading-7 text-emerald-800">
            پاسخ‌های شما ثبت شد و درمانگرتان در جلسه بعدی آن را با شما مرور خواهد کرد.
          </p>
        </div>
      )}
    </div>
  );
}

function ErrorBox({ text }: { text: string }) {
  return (
    <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{text}</p>
  );
}
