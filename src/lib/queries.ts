import { prisma } from "./db";
import { decryptField } from "./crypto";
import { parseInterpretationRule, type Band, type InterpretationRule } from "./scoring";
import type { CaseloadStatusKey } from "./bands";

/**
 * کوئری‌های تحلیلی داشبورد — خلاصه پیش‌جلسه (۷.۱) و نمای کل مراجعان (۷.۲ / ۴.۷)
 */

export type BandInfo = { key: string; label: string; color: string };

export type TrendPoint = {
  dateISO: string;
  raw: number;
  band: BandInfo | null;
  change: number | null;
  /** شاخص تغییر قابل‌اعتماد نسبت به نوبت قبل — فاز ۱ */
  rci: number | null;
  reliableChange: boolean;
};

export type InstrumentTrend = {
  code: string;
  titleFa: string;
  direction: string;
  points: TrendPoint[];
  latest: TrendPoint | null;
  rule: InterpretationRule | null;
  dischargeBelow?: number;
};

export type CaseloadRow = {
  id: string;
  displayName: string;
  pseudonymCode: string;
  clientStatus: string;
  tags: string;
  consentGiven: boolean;
  redFlag: boolean;
  trendStatus: CaseloadStatusKey;
  openSafety: number;
  openWarnings: number;
  overdueCount: number;
  pendingCount: number;
  lastMeasurementISO: string | null;
  latest: Record<string, TrendPoint | null>;
};

/** منقضی‌سازی تنبل فرم‌های گذشته‌از‌اعتبار */
async function expireStaleAssessments(therapistId: string) {
  await prisma.assessment.updateMany({
    where: {
      status: { in: ["sent", "opened"] },
      tokenExpiresAt: { lt: new Date() },
      client: { therapistId },
    },
    data: { status: "expired" },
  });
}

export async function getCaseload(therapistId: string): Promise<CaseloadRow[]> {
  await expireStaleAssessments(therapistId);

  const clients = await prisma.client.findMany({
    where: { therapistId, status: { not: "erased" } },
    orderBy: { createdAt: "desc" },
  });
  const clientIds = clients.map((c) => c.id);
  if (clientIds.length === 0) return [];

  const [alerts, assessments, consents, instruments] = await Promise.all([
    prisma.alert.findMany({ where: { clientId: { in: clientIds }, status: "open" } }),
    prisma.assessment.findMany({
      where: { clientId: { in: clientIds } },
      include: { instrument: true, score: true },
      orderBy: { completedAt: "desc" },
    }),
    prisma.consent.findMany({ where: { clientId: { in: clientIds }, withdrawnAt: null } }),
    prisma.instrument.findMany({ where: { active: true } }),
  ]);

  const ruleByCode = new Map(
    instruments.map((i) => [i.code, parseInterpretationRule(i.interpretationRule)])
  );

  const rows: CaseloadRow[] = [];
  const now = Date.now();

  for (const client of clients) {
    const clientAlerts = alerts.filter((a) => a.clientId === client.id);
    const clientAssessments = assessments.filter((a) => a.clientId === client.id);
    const consentGiven = consents.some((c) => c.clientId === client.id);

    const completed = clientAssessments.filter(
      (a) => a.status === "completed" && a.score && a.completedAt
    );
    const pending = clientAssessments.filter(
      (a) => (a.status === "sent" || a.status === "opened") && a.tokenExpiresAt.getTime() > now
    );
    const overdue = clientAssessments.filter((a) => a.status === "expired");

    // آخرین نمره هر مقیاس + سیگنال روند (آخرین تغییر و مجموع دو تغییر آخر)
    const latest: Record<string, TrendPoint | null> = {};
    const lastChanges: number[] = [];
    const twoChangeSums: number[] = [];
    const baselineDrops: number[] = [];
    let dischargeCandidate = false;
    for (const inst of instruments) {
      const forInst = completed.filter((a) => a.instrument.code === inst.code);
      const last = forInst[0];
      if (last?.score) {
        const rule = ruleByCode.get(inst.code) ?? null;
        const bandDef = rule?.bands.find((b) => last.score!.severityBand === b.key) ?? null;
        latest[inst.code] = {
          dateISO: (last.completedAt ?? last.createdAt).toISOString(),
          raw: last.score.rawScore,
          band: bandDef ? { key: bandDef.key, label: bandDef.label, color: bandDef.color } : null,
          change: last.score.changeFromPrevious,
          rci: last.score.rciValue ?? null,
          reliableChange: last.score.reliableChange ?? false,
        };
        if (inst.direction === "lower_better") {
          const c1 = last.score.changeFromPrevious;
          const c2 = forInst[1]?.score?.changeFromPrevious ?? null;
          if (c1 !== null && c1 !== undefined) lastChanges.push(c1);
          if (c1 != null && c2 != null) twoChangeSums.push(c1 + c2);
          // بهبود خالص از ابتدا درمان (مثلاً PHQ-9 از ۱۶ به ۵)
          const first = forInst[forInst.length - 1];
          if (first?.score) {
            baselineDrops.push(first.score.rawScore - last.score.rawScore);
          }
          const threshold = rule?.thresholds;
          if (
            threshold?.dischargeBelow !== undefined &&
            last.score.rawScore < threshold.dischargeBelow &&
            forInst.length >= 2
          ) {
            const fresh =
              now - (last.completedAt ?? last.createdAt).getTime() < 21 * 24 * 3600 * 1000;
            if (fresh) dischargeCandidate = true;
          }
        }
      } else {
        latest[inst.code] = null;
      }
    }

    const openSafety = clientAlerts.filter(
      (a) => a.type === "safety" && a.severity === "critical"
    ).length;
    const openDeterioration = clientAlerts.filter((a) => a.type === "deterioration").length;
    const openDropout = clientAlerts.filter((a) => a.type === "dropout_risk").length;
    const openWarnings = clientAlerts.length - openSafety;

    // اولویت وضعیت رنگی (۴.۷)
    let trendStatus: CaseloadStatusKey = "stable";
    if (openSafety > 0) trendStatus = "safety";
    else if (openDeterioration > 0) trendStatus = "deteriorating";
    else if (openDropout > 0) trendStatus = "dropout_risk";
    else if (overdue.length > 0 && pending.length === 0) trendStatus = "overdue";
    else if (dischargeCandidate) trendStatus = "discharge_ready";
    else if (lastChanges.length > 0) {
      const worst = Math.max(...lastChanges);
      const best = Math.min(...lastChanges);
      const bestSum = twoChangeSums.length > 0 ? Math.min(...twoChangeSums) : null;
      const bestBaseline = baselineDrops.length > 0 ? Math.max(...baselineDrops) : null;
      if (worst >= 3) trendStatus = "deteriorating";
      else if (best <= -3 || (bestSum !== null && bestSum <= -4) || (bestBaseline !== null && bestBaseline >= 5))
        trendStatus = "improving";
    }
    if (completed.length === 0 && pending.length === 0 && overdue.length === 0) {
      trendStatus = "no_data";
    } else if (completed.length === 0 && pending.length > 0) {
      trendStatus = "no_data";
    }

    const lastMeasurement =
      completed.length > 0
        ? (completed[0]!.completedAt ?? completed[0]!.createdAt).toISOString()
        : null;

    rows.push({
      id: client.id,
      displayName: client.displayName,
      pseudonymCode: client.pseudonymCode,
      clientStatus: client.status,
      tags: client.tags,
      consentGiven,
      redFlag: client.redFlag,
      trendStatus,
      openSafety,
      openWarnings,
      overdueCount: overdue.length,
      pendingCount: pending.length,
      lastMeasurementISO: lastMeasurement,
      latest,
    });
  }
  return rows;
}

export type ClientSummary = {
  /** پرچم قرمز ریسک (آینهٔ سطح بالا برای نمایش در سربرگ صفحات) */
  redFlag: boolean;
  redFlagNote: string | null;
  redFlagAtISO: string | null;
  client: {
    id: string;
    displayName: string;
    pseudonymCode: string;
    phone: string | null;
    dobISO: string | null;
    therapyStartISO: string;
    primaryDx: string | null;
    tags: string;
    status: string;
    requireDobCheck: boolean;
    redFlag: boolean;
    redFlagNote: string | null;
    redFlagAtISO: string | null;
    createdAtISO: string;
  };
  intake: {
    id: string;
    createdAtISO: string;
    updatedAtISO: string;
  } | null;
  noteCount: number;
  consent: { acceptedAtISO: string; version: string } | null;
  trends: InstrumentTrend[];
  openAlerts: {
    id: string;
    type: string;
    severity: string;
    message: string;
    createdAtISO: string;
    /** کد مقیاس عامل هشدار (از meta) — برای پیوند مستقیم به نمودار روند */
    instrumentCode: string | null;
  }[];
  recentAlerts: {
    id: string;
    type: string;
    severity: string;
    status: string;
    message: string;
    createdAtISO: string;
  }[];
  flaggedResponses: { dateISO: string; instrumentTitle: string; itemText: string; value: number; maxValue: number }[];
  /** پیش‌نویس تفسیر آزمون‌های تخصصی (۴.۶ — فاز ۱) */
  interpretationDrafts: {
    assessmentId: string;
    dateISO: string;
    instrumentCode: string;
    instrumentTitle: string;
    raw: number;
    draft: string;
  }[];
  pendingForms: {
    id: string;
    instrumentTitle: string;
    status: string;
    expiresAtISO: string;
    sentAtISO: string;
  }[];
  history: {
    id: string;
    instrumentCode: string;
    instrumentTitle: string;
    status: string;
    dateISO: string;
    raw: number | null;
    band: BandInfo | null;
    change: number | null;
    rci: number | null;
    reliableChange: boolean;
    direction: string;
  }[];
  schedules: { instrumentCode: string; frequency: string; nextDueISO: string | null; active: boolean }[];
};

export async function getClientSummary(
  therapistId: string,
  clientId: string
): Promise<ClientSummary | null> {
  const client = await prisma.client.findFirst({
    where: { id: clientId, therapistId },
  });
  if (!client || client.status === "erased") return null;

  await expireStaleAssessments(therapistId);

  const [consent, assessments, instruments, alerts, schedules] = await Promise.all([
    prisma.consent.findFirst({ where: { clientId, withdrawnAt: null }, orderBy: { acceptedAt: "desc" } }),
    prisma.assessment.findMany({
      where: { clientId },
      include: { instrument: true, score: true, responses: { include: { item: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.instrument.findMany({ where: { active: true }, include: { items: true } }),
    prisma.alert.findMany({ where: { clientId }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.schedule.findMany({ where: { clientId }, include: { instrument: true } }),
  ]);
  const [intake, noteCount] = await Promise.all([
    prisma.intake.findUnique({ where: { clientId } }),
    prisma.progressNote.count({ where: { clientId } }),
  ]);

  const ruleByCode = new Map(
    instruments.map((i) => [i.code, parseInterpretationRule(i.interpretationRule)])
  );

  const trends: InstrumentTrend[] = [];
  for (const inst of instruments) {
    const completed = assessments
      .filter((a) => a.instrumentId === inst.id && a.status === "completed" && a.score && a.completedAt)
      .sort((a, b) => (a.completedAt!.getTime() ?? 0) - (b.completedAt!.getTime() ?? 0));
    if (completed.length === 0) continue;
    const rule = ruleByCode.get(inst.code) ?? null;
    const points: TrendPoint[] = completed.map((a) => {
      const bandDef = rule?.bands.find((b) => a.score!.severityBand === b.key) ?? null;
      return {
        dateISO: (a.completedAt ?? a.createdAt).toISOString(),
        raw: a.score!.rawScore,
        band: bandDef ? { key: bandDef.key, label: bandDef.label, color: bandDef.color } : null,
        change: a.score!.changeFromPrevious,
        rci: a.score!.rciValue ?? null,
        reliableChange: a.score!.reliableChange ?? false,
      };
    });
    trends.push({
      code: inst.code,
      titleFa: inst.titleFa,
      direction: inst.direction,
      points,
      latest: points[points.length - 1] ?? null,
      rule,
      dischargeBelow: rule?.thresholds.dischargeBelow,
    });
  }

  const flaggedResponses: ClientSummary["flaggedResponses"] = [];
  for (const a of assessments) {
    if (a.status !== "completed" || !a.completedAt) continue;
    for (const r of a.responses) {
      if (r.item.safetyFlag && r.value > 0) {
        const opts = r.item.optionsJson as { values?: number[]; max?: number };
        const maxValue = opts.values ? Math.max(...opts.values) : opts.max ?? 3;
        flaggedResponses.push({
          dateISO: a.completedAt.toISOString(),
          instrumentTitle: a.instrument.titleFa,
          itemText: r.item.textFa,
          value: r.value,
          maxValue,
        });
      }
    }
  }
  flaggedResponses.sort((x, y) => y.dateISO.localeCompare(x.dateISO));

  const interpretationDrafts: ClientSummary["interpretationDrafts"] = assessments
    .filter((a) => a.status === "completed" && a.completedAt && a.score?.interpretationDraft)
    .map((a) => ({
      assessmentId: a.id,
      dateISO: (a.completedAt ?? a.createdAt).toISOString(),
      instrumentCode: a.instrument.code,
      instrumentTitle: a.instrument.titleFa,
      raw: a.score!.rawScore,
      draft: a.score!.interpretationDraft!,
    }))
    .slice(0, 10);

  const bandFor = (code: string, key: string | null): BandInfo | null => {
    if (!key) return null;
    const rule = ruleByCode.get(code) ?? null;
    const b = rule?.bands.find((x) => x.key === key) ?? null;
    return b ? { key: b.key, label: b.label, color: b.color } : null;
  };

  const history: ClientSummary["history"] = assessments.slice(0, 30).map((a) => ({
    id: a.id,
    instrumentCode: a.instrument.code,
    instrumentTitle: a.instrument.titleFa,
    status: a.status,
    dateISO: (a.completedAt ?? a.sentAt ?? a.createdAt).toISOString(),
    raw: a.score?.rawScore ?? null,
    band: bandFor(a.instrument.code, a.score?.severityBand ?? null),
    change: a.score?.changeFromPrevious ?? null,
    rci: a.score?.rciValue ?? null,
    reliableChange: a.score?.reliableChange ?? false,
    direction: a.instrument.direction,
  }));

  return {
    redFlag: client.redFlag,
    redFlagNote: client.redFlagNote,
    redFlagAtISO: client.redFlagAt?.toISOString() ?? null,
    client: {
      id: client.id,
      displayName: client.displayName,
      pseudonymCode: client.pseudonymCode,
      phone: client.phoneEncrypted ? decryptField(client.phoneEncrypted) : null,
      dobISO: client.dob,
      therapyStartISO: client.therapyStartDate.toISOString(),
      primaryDx: client.primaryDx,
      tags: client.tags,
      status: client.status,
      requireDobCheck: client.requireDobCheck,
      redFlag: client.redFlag,
      redFlagNote: client.redFlagNote,
      redFlagAtISO: client.redFlagAt?.toISOString() ?? null,
      createdAtISO: client.createdAt.toISOString(),
    },
    intake: intake
      ? {
          id: intake.id,
          createdAtISO: intake.createdAt.toISOString(),
          updatedAtISO: intake.updatedAt.toISOString(),
        }
      : null,
    noteCount,
    consent: consent
      ? { acceptedAtISO: consent.acceptedAt.toISOString(), version: consent.consentTextVersion }
      : null,
    trends,
    openAlerts: alerts
      .filter((a) => a.status === "open")
      .map((a) => ({
        id: a.id,
        type: a.type,
        severity: a.severity,
        message: a.message,
        createdAtISO: a.createdAt.toISOString(),
        instrumentCode:
          (a.meta as { instrument?: string } | null)?.instrument ?? null,
      })),
    recentAlerts: alerts.slice(0, 10).map((a) => ({
      id: a.id,
      type: a.type,
      severity: a.severity,
      status: a.status,
      message: a.message,
      createdAtISO: a.createdAt.toISOString(),
    })),
    flaggedResponses: flaggedResponses.slice(0, 10),
    interpretationDrafts,
    pendingForms: assessments
      .filter((a) => a.status === "sent" || a.status === "opened")
      .map((a) => ({
        id: a.id,
        instrumentTitle: a.instrument.titleFa,
        status: a.status,
        expiresAtISO: a.tokenExpiresAt.toISOString(),
        sentAtISO: (a.sentAt ?? a.createdAt).toISOString(),
      })),
    history,
    schedules: schedules.map((s) => ({
      instrumentCode: s.instrument.code,
      frequency: s.frequency,
      nextDueISO: s.nextDueAt?.toISOString() ?? null,
      active: s.active,
    })),
  };
}

/** کتابخانه آزمون‌ها (۸) — شامل آزمون‌های قفل‌شده (گیت مجوز ۹.۴)؛ فقط متادیتا، بدون آیتم‌ها */
export async function listInstruments() {
  const instruments = await prisma.instrument.findMany({
    include: { items: { select: { id: true } } },
    orderBy: [{ active: "desc" }, { code: "asc" }],
  });
  return instruments.map((i) => ({
    id: i.id,
    code: i.code,
    titleFa: i.titleFa,
    category: i.category,
    type: i.type,
    numItems: i.numItems,
    estMinutes: i.estMinutes,
    direction: i.direction,
    licenseStatus: i.licenseStatus,
    licenseNotes: i.licenseNotes,
    version: i.version,
    active: i.active,
    itemCount: i.items.length,
  }));
}
