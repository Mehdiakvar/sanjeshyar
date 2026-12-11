import { prisma } from "./db";

/**
 * AuditLog — ثبت هر دسترسی و عملیات روی داده بالینی (بخش ۹.۱ PRD)
 * هیچ PII در متا ذخیره نمی‌شود.
 */

export type AuditAction =
  | "login_success"
  | "login_failed"
  | "logout"
  | "profile_update"
  | "terms_accept"
  | "client_create"
  | "client_view"
  | "client_update"
  | "client_erase"
  | "consent_accept"
  | "consent_view"
  | "assessment_send"
  | "assessment_open"
  | "assessment_submit"
  | "alert_ack"
  | "alert_resolve"
  | "schedule_update"
  | "settings_view"
  | "instruments_view"
  | "caseload_view"
  | "report_view"
  | "report_export"
  | "intake_view"
  | "intake_edit"
  | "intake_save"
  | "note_view"
  | "note_create"
  | "note_update"
  | "note_delete"
  | "note_sign"
  | "red_flag_on"
  | "red_flag_off"
  | "dx_search"
  | "scheduler_run"
  | "sms_outbox_view";

export async function logAudit(input: {
  actorId: string;
  actorRole: "therapist" | "client" | "system";
  action: AuditAction;
  entity: string;
  entityId?: string | null;
  ip?: string | null;
  meta?: Record<string, unknown>;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId,
        actorRole: input.actorRole,
        action: input.action,
        entity: input.entity,
        entityId: input.entityId ?? null,
        ip: input.ip ?? null,
        meta: (input.meta ?? undefined) as never,
      },
    });
  } catch (e) {
    console.error("[audit] failed:", e);
  }
}

/** برچسب فارسی رویدادها برای UI */
export const AUDIT_LABELS: Record<string, string> = {
  login_success: "ورود موفق",
  login_failed: "ورود ناموفق",
  logout: "خروج",
  profile_update: "به‌روزرسانی پروفایل",
  terms_accept: "پذیرش شرایط",
  client_create: "ایجاد مراجع",
  client_view: "مشاهده پرونده مراجع",
  client_update: "ویرایش مراجع",
  client_erase: "حذف/ناشناس‌سازی داده مراجع",
  consent_accept: "ثبت رضایت مراجع",
  consent_view: "نمایش صفحه رضایت",
  assessment_send: "ارسال فرم سنجش",
  assessment_open: "بازکردن فرم توسط مراجع",
  assessment_submit: "ثبت پاسخ‌ها",
  alert_ack: "رسیدگی به هشدار",
  alert_resolve: "بستن هشدار",
  schedule_update: "تنظیم زمان‌بندی",
  settings_view: "مشاهده تنظیمات",
  instruments_view: "مشاهده کتابخانه آزمون",
  caseload_view: "مشاهده فهرست مراجعان",
  report_view: "مشاهده گزارش روند",
  report_export: "خروجی PDF گزارش",
  intake_view: "مشاهده فرم پذیرش",
  intake_edit: "ویرایش فرم پذیرش",
  intake_save: "ذخیره فرم پذیرش",
  note_view: "مشاهده یادداشت جلسه",
  note_create: "ثبت یادداشت جلسه",
  note_update: "ویرایش یادداشت جلسه",
  note_delete: "حذف یادداشت جلسه",
  note_sign: "امضای یادداشت جلسه",
  red_flag_on: "فعال‌سازی پرچم قرمز پرونده",
  red_flag_off: "پایان پرچم قرمز پرونده",
  dx_search: "جستجوی تشخیص DSM-5-TR/ICD-11",
  scheduler_run: "اجرای زمان‌بند",
  sms_outbox_view: "مشاهده صندوق پیامک توسعه",
};
