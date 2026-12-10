import { cookies, headers } from "next/headers";
import type { NextRequest } from "next/server";
import { prisma } from "./db";
import { generateToken, sha256 } from "./crypto";
import { SESSION_IDLE_MINUTES, SESSION_MAX_DAYS } from "./constants";

export const SESSION_COOKIE = "mbc_session";

export type SessionTherapist = {
  id: string;
  phone: string;
  fullName: string | null;
  specialty: string | null;
  licenseNo: string | null;
  timezone: string;
  termsAcceptedAt: Date | null;
  safetyMessage: string | null;
  defaultInstruments: unknown;
  alertSettings: unknown;
  status: string;
};

/**
 * ساخت نشست امن برای درمانگر؛ کوکی httpOnly + نشست لغزان
 * (خروج خودکار پس از بی‌فعالیتی SESSION_IDLE_MINUTES)
 */
export async function createSession(therapistId: string): Promise<string> {
  const token = generateToken(24);
  const h = await headers();
  const expiresAt = new Date(Date.now() + SESSION_IDLE_MINUTES * 60 * 1000);
  await prisma.therapistSession.create({
    data: {
      tokenHash: sha256(token),
      therapistId,
      expiresAt,
      ip: clientIp(h),
      userAgent: h.get("user-agent")?.slice(0, 250) ?? null,
    },
  });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: SESSION_MAX_DAYS * 24 * 60 * 60,
  });
  return token;
}

/** دریافت درمانگر جاری از نشست؛ نزدیک‌ترین expiresAt را تمدید می‌کند */
export async function getCurrentTherapist(): Promise<SessionTherapist | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const tokenHash = sha256(token);
  const session = await prisma.therapistSession.findUnique({
    where: { tokenHash },
    include: { therapist: true },
  });
  if (!session) return null;
  const now = new Date();
  if (session.expiresAt < now) {
    await prisma.therapistSession.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  if (session.therapist.status !== "active") return null;
  // نشست لغزان: تمدید تا سقف عمر مطلق
  const maxEnd = new Date(session.createdAt.getTime() + SESSION_MAX_DAYS * 24 * 60 * 60 * 1000);
  const nextExpiry = new Date(now.getTime() + SESSION_IDLE_MINUTES * 60 * 1000);
  await prisma.therapistSession
    .update({
      where: { id: session.id },
      data: { lastSeenAt: now, expiresAt: nextExpiry < maxEnd ? nextExpiry : maxEnd },
    })
    .catch(() => {});
  const t = session.therapist;
  return {
    id: t.id,
    phone: t.phone,
    fullName: t.fullName,
    specialty: t.specialty,
    licenseNo: t.licenseNo,
    timezone: t.timezone,
    termsAcceptedAt: t.termsAcceptedAt,
    safetyMessage: t.safetyMessage,
    defaultInstruments: t.defaultInstruments,
    alertSettings: t.alertSettings,
    status: t.status,
  };
}

/** گارد API: درمانگر لاگین‌شده یا ۴۰۱ */
export async function requireTherapist() {
  const therapist = await getCurrentTherapist();
  return therapist;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    await prisma.therapistSession.deleteMany({ where: { tokenHash: sha256(token) } });
  }
  store.delete(SESSION_COOKIE);
}

export function clientIp(req: NextRequest | Headers): string {
  if (req instanceof Headers) {
    return (
      req.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.get("x-real-ip") ||
      "internal"
    );
  }
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "internal"
  );
}
