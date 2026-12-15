"use server";

import * as XLSX from "xlsx";
import { createAnonymizedToken } from "@/lib/crypto";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { Beneficiary } from "@/types";
import { STAGE_META } from "@/data/mock-data";

/**
 * Rebuilds the aggregated, anonymized `analytics_summary` row in Supabase PostgreSQL
 */
export async function updateAnalyticsSummaryAction() {
  const supabase = getSupabaseAdmin();
  if (!supabase) return { ok: true as const, synced: false };

  const [{ data: bens }, { data: incs }] = await Promise.all([
    supabase
      .from("beneficiaries")
      .select("stage, risk_level, governorate")
      .eq("is_deleted", false),
    supabase.from("safeguarding_incidents").select("status"),
  ]);

  const byStage: Record<string, number> = {};
  const byRisk: Record<string, number> = { high: 0, medium: 0, low: 0 };
  const byGovernorate: Record<string, number> = {};

  (bens || []).forEach((d) => {
    byStage[d.stage] = (byStage[d.stage] || 0) + 1;
    if (d.risk_level) byRisk[d.risk_level] = (byRisk[d.risk_level] || 0) + 1;
    const gov = d.governorate || "غير محدد";
    byGovernorate[gov] = (byGovernorate[gov] || 0) + 1;
  });

  const incidentsByStatus: Record<string, number> = {};
  (incs || []).forEach((d) => {
    incidentsByStatus[d.status] = (incidentsByStatus[d.status] || 0) + 1;
  });

  await supabase.from("analytics_summary").upsert({
    id: "summary",
    total_beneficiaries: (bens || []).length,
    by_stage: byStage,
    by_risk: byRisk,
    by_governorate: byGovernorate,
    total_incidents: (incs || []).length,
    incidents_by_status: incidentsByStatus,
    updated_at: new Date().toISOString(),
  });

  return { ok: true as const, synced: true };
}

/**
 * Generates a genuine `.xlsx` Excel workbook with Arabic RTL sheet layout
 * and optional cryptographic HMAC-SHA256 PII anonymization for donor reports.
 */
export async function generateMealExcelAction(params: {
  beneficiaries: Beneficiary[];
  anonymize: boolean;
}) {
  const rows = params.beneficiaries.map((b) => ({
    "الرمز المرجعي": params.anonymize
      ? createAnonymizedToken(b.caseCode, "CG-ANON")
      : b.caseCode,
    "اسم المستفيد": params.anonymize ? "[مخفي — Anonymized]" : b.fullName,
    "الرقم الوطني": params.anonymize ? "[مخفي]" : b.nationalId || "غير مقيد",
    "الجنس": b.gender === "male" ? "ذكر" : "أنثى",
    "العمر": b.age,
    "المحافظة": b.location.governorate,
    "المنطقة": params.anonymize ? "[مخفي]" : b.location.area,
    "هاتف مقدم الرعاية": params.anonymize ? "***-***-****" : b.caregiver.phone,
    "مرحلة الحالة":
      STAGE_META.find((s) => s.key === b.stage)?.shortLabel || b.stage,
    "مستوى الخطورة":
      b.riskLevel === "high"
        ? "مرتفع / عاجل"
        : b.riskLevel === "medium"
        ? "متوسط"
        : "منخفض",
    "أهداف خطة الرعاية": b.carePlans.length,
    "جلسات المتابعة": b.sessions.length,
    "تاريخ التسجيل": b.createdAt,
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  worksheet["!views"] = [{ RTL: true }];
  worksheet["!cols"] = [
    { wch: 18 },
    { wch: 24 },
    { wch: 16 },
    { wch: 10 },
    { wch: 8 },
    { wch: 14 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "تقرير حُرّاس الطفولة MEAL");

  const buffer = XLSX.write(workbook, { type: "base64", bookType: "xlsx" });

  return {
    ok: true as const,
    base64: buffer,
    fileName: params.anonymize
      ? "child-guardians-syria-meal-anonymized.xlsx"
      : "child-guardians-syria-meal-internal.xlsx",
  };
}
