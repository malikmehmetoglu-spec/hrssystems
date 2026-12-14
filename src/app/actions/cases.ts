"use server";

import { getAdminDb } from "@/lib/firebase/admin";
import { getServerSession } from "@/lib/auth/session";
import { generateSearchKeywords } from "@/lib/search-keywords";
import { Beneficiary, CaseStage } from "@/types";
import { updateAnalyticsSummaryAction } from "./analytics";

export async function createBeneficiaryAction(params: {
  beneficiary: Omit<
    Beneficiary,
    "assessments" | "carePlans" | "sessions" | "referrals" | "attachments"
  >;
  callerRole: string;
}) {
  const session = await getServerSession();
  const role = session?.role || params.callerRole;

  if (role !== "case_worker" && role !== "case_supervisor") {
    return { ok: false as const, error: "غير مصرح بإنشاء ملف حالة جديد." };
  }

  const searchKeywords = generateSearchKeywords(
    params.beneficiary.fullName,
    params.beneficiary.caseCode,
    params.beneficiary.nationalId
  );

  const adminDb = getAdminDb();
  if (adminDb) {
    const nowIso = new Date().toISOString();
    await adminDb
      .collection("beneficiaries")
      .doc(params.beneficiary.id)
      .set({
        ...params.beneficiary,
        searchKeywords,
        isDeleted: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

    await adminDb.collection("audit_logs").add({
      actorId: session?.uid || params.beneficiary.assignedTo,
      actorName: session?.fullName || params.beneficiary.assignedToName,
      actorRole: role,
      action: "EDIT_CASE",
      targetId: params.beneficiary.caseCode,
      targetLabel: `تسجيل ملف حالة جديد ${params.beneficiary.caseCode}`,
      timestamp: nowIso,
    });

    await updateAnalyticsSummaryAction();
  }

  return { ok: true as const, searchKeywords };
}

export async function updateBeneficiaryStageAction(params: {
  beneficiaryId: string;
  caseCode: string;
  stage: CaseStage;
  callerRole: string;
}) {
  const session = await getServerSession();
  const role = session?.role || params.callerRole;

  if (role !== "case_worker" && role !== "case_supervisor") {
    return { ok: false as const, error: "غير مصرح بتعديل مرحلة الحالة." };
  }

  const adminDb = getAdminDb();
  if (adminDb) {
    const nowIso = new Date().toISOString();
    await adminDb
      .collection("beneficiaries")
      .doc(params.beneficiaryId)
      .update({
        stage: params.stage,
        updatedAt: nowIso,
      });
    await updateAnalyticsSummaryAction();
  }

  return { ok: true as const };
}

/**
 * Soft Delete Only — Hard deletes are strictly forbidden by PRD & firestore.rules.
 */
export async function softDeleteBeneficiaryAction(params: {
  beneficiaryId: string;
  caseCode: string;
  callerRole: string;
}) {
  const session = await getServerSession();
  const role = session?.role || params.callerRole;

  if (role !== "case_supervisor") {
    return {
      ok: false as const,
      error: "أرشفة الملف (Soft Delete) محصورة بمشرف إدارة الحالات.",
    };
  }

  const adminDb = getAdminDb();
  if (adminDb) {
    const nowIso = new Date().toISOString();
    await adminDb
      .collection("beneficiaries")
      .doc(params.beneficiaryId)
      .update({
        isDeleted: true,
        deletedAt: nowIso,
        updatedAt: nowIso,
      });
    await updateAnalyticsSummaryAction();
  }

  return { ok: true as const };
}
