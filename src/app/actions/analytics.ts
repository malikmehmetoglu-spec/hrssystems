"use server";

import * as XLSX from "xlsx";
import { createAnonymizedToken } from "@/lib/crypto";
import { getAdminDb } from "@/lib/firebase/admin";
import { Beneficiary } from "@/types";
import { STAGE_META } from "@/data/mock-data";

/**
 * Rebuilds the aggregated, anonymized `analytics/summary` document in Firestore
 * so MEAL dashboards get instant metrics without heavy collection scans.
 */
export async function updateAnalyticsSummaryAction() {
  const adminDb = getAdminDb();
  if (!adminDb) return { ok: true as const, synced: false };

  const [benSnap, incSnap] = await Promise.all([
    adminDb.collection("beneficiaries").where("isDeleted", "==", false).get(),
    adminDb.collection("safeguarding_incidents").get(),
  ]);

  const byStage: Record<string, number> = {};
  const byRisk: Record<string, number> = { high: 0, medium: 0, low: 0 };
  const byGovernorate: Record<string, number> = {};

  benSnap.forEach((doc) => {
    const d = doc.data();
    byStage[d.stage] = (byStage[d.stage] || 0) + 1;
    if (d.riskLevel) byRisk[d.riskLevel] = (byRisk[d.riskLevel] || 0) + 1;
    const gov = d.location?.governorate || "غير محدد";
    byGovernorate[gov] = (byGovernorate[gov] || 0) + 1;
  });

  const incidentsByStatus: Record<string, number> = {};
  incSnap.forEach((doc) => {
    const d = doc.data();
    incidentsByStatus[d.status] = (incidentsByStatus[d.status] || 0) + 1;
  });

  await adminDb.collection("analytics").doc("summary").set({
    totalBeneficiaries: benSnap.size,
    byStage,
    byRisk,
    byGovernorate,
    totalIncidents: incSnap.size,
    incidentsByStatus,
    updatedAt: new Date().toISOString(),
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
    "اسم المستفيد": params.anonymize
      ? "[مخفي — Anonymized]"
      : b.fullName,
    "الرقم الوطني": params.anonymize
      ? "[مخفي]"
      : b.nationalId || "غير مقيد",
    "الجنس": b.gender === "male" ? "ذكر" : "أنثى",
    "العمر": b.age,
    "المحافظة": b.location.governorate,
    "المنطقة": params.anonymize ? "[مخفي]" : b.location.area,
    "هاتف مقدم الرعاية": params.anonymize
      ? "***-***-****"
      : b.caregiver.phone,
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
