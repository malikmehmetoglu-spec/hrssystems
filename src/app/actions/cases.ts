"use server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getServerSession } from "@/lib/auth/session";
import { generateSearchKeywords } from "@/lib/search-keywords";
import {
  Assessment,
  AttachmentItem,
  Beneficiary,
  CarePlanItem,
  CaseStage,
  FollowUpSession,
  Referral,
} from "@/types";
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

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const isUuid = (v?: string) =>
      Boolean(v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v));

    const { data, error } = await supabase
      .from("beneficiaries")
      .insert({
        case_code: params.beneficiary.caseCode,
        full_name: params.beneficiary.fullName,
        search_keywords: searchKeywords,
        date_of_birth: params.beneficiary.dateOfBirth,
        age: params.beneficiary.age,
        gender: params.beneficiary.gender,
        national_id: params.beneficiary.nationalId || null,
        governorate: params.beneficiary.location.governorate,
        area: params.beneficiary.location.area,
        address_details: params.beneficiary.location.addressDetails,
        caregiver_name: params.beneficiary.caregiver.name,
        caregiver_relationship: params.beneficiary.caregiver.relationship,
        caregiver_phone: params.beneficiary.caregiver.phone,
        household_members: params.beneficiary.householdMembers,
        stage: params.beneficiary.stage,
        risk_level: params.beneficiary.riskLevel,
        assigned_to: isUuid(params.beneficiary.assignedTo)
          ? params.beneficiary.assignedTo
          : null,
        assigned_to_name: params.beneficiary.assignedToName,
        supervisor_id: isUuid(params.beneficiary.supervisorId)
          ? params.beneficiary.supervisorId
          : null,
        supervisor_name: params.beneficiary.supervisorName,
      })
      .select("id")
      .single();

    if (!error && data) {
      await supabase.from("audit_logs").insert({
        actor_id: session?.uid || params.beneficiary.assignedTo,
        actor_name: session?.fullName || params.beneficiary.assignedToName,
        actor_role: role,
        action: "EDIT_CASE",
        target_id: params.beneficiary.caseCode,
        target_label: `تسجيل ملف حالة جديد ${params.beneficiary.caseCode}`,
      });
      await updateAnalyticsSummaryAction();
      return { ok: true as const, id: data.id as string, searchKeywords };
    }
  }

  return { ok: true as const, id: params.beneficiary.id, searchKeywords };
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

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from("beneficiaries")
      .update({ stage: params.stage, updated_at: new Date().toISOString() })
      .eq("id", params.beneficiaryId);
    await updateAnalyticsSummaryAction();
  }

  return { ok: true as const };
}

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

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const nowIso = new Date().toISOString();
    await supabase
      .from("beneficiaries")
      .update({ is_deleted: true, deleted_at: nowIso, updated_at: nowIso })
      .eq("id", params.beneficiaryId);
    await updateAnalyticsSummaryAction();
  }

  return { ok: true as const };
}

export async function addAssessmentAction(params: {
  beneficiaryId: string;
  assessment: Omit<Assessment, "id">;
}) {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("assessments").insert({
      beneficiary_id: params.beneficiaryId,
      assessment_date: params.assessment.assessmentDate,
      risk_factors: params.assessment.riskFactors,
      calculated_risk_level: params.assessment.calculatedRiskLevel,
      notes: params.assessment.notes,
      created_by: params.assessment.createdBy,
    });
    await supabase
      .from("beneficiaries")
      .update({
        risk_level: params.assessment.calculatedRiskLevel,
        updated_at: new Date().toISOString(),
      })
      .eq("id", params.beneficiaryId);
    await updateAnalyticsSummaryAction();
  }
  return { ok: true as const };
}

export async function addCarePlanAction(params: {
  beneficiaryId: string;
  item: Omit<CarePlanItem, "id">;
}) {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("care_plans").insert({
      beneficiary_id: params.beneficiaryId,
      domain: params.item.domain,
      goal: params.item.goal,
      actions: params.item.actions,
      target_date: params.item.targetDate,
      status: params.item.status,
    });
  }
  return { ok: true as const };
}

export async function updateCarePlanStatusAction(params: {
  planId: string;
  status: CarePlanItem["status"];
}) {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from("care_plans")
      .update({ status: params.status })
      .eq("id", params.planId);
  }
  return { ok: true as const };
}

export async function addSessionAction(params: {
  beneficiaryId: string;
  session: Omit<FollowUpSession, "id" | "createdAt">;
}) {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("follow_up_sessions").insert({
      beneficiary_id: params.beneficiaryId,
      session_date: params.session.sessionDate,
      session_type: params.session.sessionType,
      summary: params.session.summary,
      next_steps: params.session.nextSteps,
      created_by: params.session.createdBy,
    });
  }
  return { ok: true as const };
}

export async function addReferralAction(params: {
  beneficiaryId: string;
  referral: Omit<Referral, "id">;
}) {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("referrals").insert({
      beneficiary_id: params.beneficiaryId,
      referral_date: params.referral.referralDate,
      target_organization: params.referral.targetOrganization,
      service_type: params.referral.serviceType,
      status: params.referral.status,
      notes: params.referral.notes,
    });
  }
  return { ok: true as const };
}

export async function addAttachmentAction(params: {
  beneficiaryId: string;
  attachment: Omit<AttachmentItem, "id" | "uploadedAt">;
}) {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("attachments").insert({
      beneficiary_id: params.beneficiaryId,
      file_name: params.attachment.fileName,
      category: params.attachment.category,
      file_size: params.attachment.fileSize,
      file_type: params.attachment.fileType,
      uploaded_by: params.attachment.uploadedBy,
    });
  }
  return { ok: true as const };
}
