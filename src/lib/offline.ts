/**
 * ابزارهای فرم آفلاین‌مقاوم — بخش ۹.۳ PRD
 * ذخیره موقت پاسخ‌ها در localStorage و صف ارسال خودکار هنگام اتصال.
 * کلیدها بر پایه توکن فرم‌اند؛ پس از ثبت موفق یا انقضای فرم پاک می‌شوند.
 */

const DRAFT_PREFIX = "sjy_draft_";
const PENDING_PREFIX = "sjy_pending_";

export type PendingPayload = {
  answers: { itemId: string; value: number }[];
  savedAt: number;
};

export function saveDraft(token: string, answers: Record<string, number>) {
  try {
    localStorage.setItem(DRAFT_PREFIX + token, JSON.stringify({ answers, savedAt: Date.now() }));
  } catch {
    /* حافظه پر است — نادیده بگیر */
  }
}

export function loadDraft(token: string): Record<string, number> | null {
  try {
    const raw = localStorage.getItem(DRAFT_PREFIX + token);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { answers?: Record<string, number> };
    return parsed.answers && Object.keys(parsed.answers).length > 0 ? parsed.answers : null;
  } catch {
    return null;
  }
}

export function clearDraft(token: string) {
  try {
    localStorage.removeItem(DRAFT_PREFIX + token);
  } catch {
    /* noop */
  }
}

export function queuePending(token: string, answers: Record<string, number>) {
  try {
    const payload: PendingPayload = {
      answers: Object.entries(answers).map(([itemId, value]) => ({ itemId, value })),
      savedAt: Date.now(),
    };
    localStorage.setItem(PENDING_PREFIX + token, JSON.stringify(payload));
  } catch {
    /* noop */
  }
}

export function getPending(token: string): PendingPayload | null {
  try {
    const raw = localStorage.getItem(PENDING_PREFIX + token);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingPayload;
    return Array.isArray(parsed.answers) && parsed.answers.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function clearPending(token: string) {
  try {
    localStorage.removeItem(PENDING_PREFIX + token);
  } catch {
    /* noop */
  }
}
