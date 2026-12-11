import { NextRequest, NextResponse } from "next/server";
import { getCurrentTherapist } from "@/lib/session";
import { logAudit } from "@/lib/audit";
import { searchDiagnoses } from "@/lib/diagnoses-data";

/** GET /api/dx?q=… — جستجوی تشخیص DSM-5-TR (ICD-10-CM) با کد ICD-11 مرجع
 *  تکمیل خودکار برای فرم پذیرش؛ جستجو فارسی/انگلیسی/کد؛ بدون PII در ممیزی. */
export async function GET(req: NextRequest) {
  const t = await getCurrentTherapist();
  if (!t) return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 60);
  if (!q) return NextResponse.json({ ok: true, results: [] });

  const results = searchDiagnoses(q, 12);
  await logAudit({
    actorId: t.id,
    actorRole: "therapist",
    action: "dx_search",
    entity: "DxLibrary",
    entityId: null,
    ip: null,
    meta: { hits: results.length },
  });
  return NextResponse.json({ ok: true, results });
}
