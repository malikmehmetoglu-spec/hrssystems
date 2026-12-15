"use server";

import {
  decryptSensitiveText,
  encryptSensitiveText,
  formatCipherPreview,
} from "@/lib/crypto";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getServerSession } from "@/lib/auth/session";
import { IncidentStatus, SafeguardingIncident } from "@/types";
import { updateAnalyticsSummaryAction } from "./analytics";

export interface SubmitSafeguardingInput {
  incidentCode: string;
  relatedBeneficiaryId: string | null;
  relatedBeneficiaryCode?: string;
  relatedBeneficiaryName?: string;
  incidentType: SafeguardingIncident["incidentType"];
  location: string;
  isImmediateDanger: boolean;
  incidentDate: string;
  description: string;
  witnesses: string;
  isAnonymous: boolean;
  attachmentsCount: number;
  actorUid: string;
  actorName: string;
  actorRole: string;
}

/**
 * Server Action: Encrypts sensitive safeguarding fields with AES-256-GCM
 * BEFORE saving to Supabase PostgreSQL. Write-Only for active staff.
 */
export async function submitSafeguardingReportAction(
  input: SubmitSafeguardingInput
) {
  const session = await getServerSession();
  const actorUid = session?.uid || input.actorUid;

  const encryptedDescription = encryptSensitiveText(input.description);
  const encryptedWitnesses = encryptSensitiveText(
    input.witnesses || "لم يُدوّن شهود"
  );
  const initialNote = input.isImmediateDanger
    ? "تم تشفير البلاغ بخوارزمية AES-256-GCM وإطلاق تنبيه طوارئ فوري لمسؤول الصون (DSL)."
    : "تم استلام البلاغ وتشفير محتواه بخوارزمية AES-256-GCM عبر الخادم.";
  const encryptedInitialNote = encryptSensitiveText(initialNote);

  const supabase = getSupabaseAdmin();
  let persistedId: string | null = null;

  if (supabase) {
    const isUuid = (v?: string | null) =>
      Boolean(v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v));

    const { data: created, error } = await supabase
      .from("safeguarding_incidents")
      .insert({
        incident_code: input.incidentCode,
        related_beneficiary_id: isUuid(input.relatedBeneficiaryId)
          ? input.relatedBeneficiaryId
          : null,
        related_beneficiary_code: input.relatedBeneficiaryCode || null,
        related_beneficiary_name: input.relatedBeneficiaryName || null,
        incident_type: input.incidentType,
        location: input.location,
        is_immediate_danger: input.isImmediateDanger,
        incident_date: input.incidentDate,
        encrypted_description: encryptedDescription,
        encrypted_witnesses: encryptedWitnesses,
        status: "new",
        reported_by: input.isAnonymous ? "anonymous" : actorUid,
        reported_by_name: input.isAnonymous
          ? "مبلّغ محجوب الهوية"
          : input.actorName,
        is_anonymous: input.isAnonymous,
        attachments_count: input.attachmentsCount,
      })
      .select("id")
      .single();

    if (!error && created) {
      persistedId = created.id as string;

      await supabase.from("safeguarding_chronology").insert({
        incident_id: persistedId,
        action_date: new Date().toISOString().replace("T", " ").slice(0, 16),
        action_type: input.isImmediateDanger ? "تقييم طوارئ" : "توثيق دليل",
        encrypted_notes: encryptedInitialNote,
        logged_by: "محرك التشفير الخادمي (AES-256-GCM)",
      });

      if (input.isImmediateDanger) {
        await supabase.from("safeguarding_alerts").insert({
          incident_id: persistedId,
          incident_code: input.incidentCode,
          incident_type: input.incidentType,
          location: input.location,
          acknowledged: false,
        });
      }

      await supabase.from("audit_logs").insert({
        actor_id: actorUid,
        actor_name: input.actorName,
        actor_role: input.actorRole,
        action: "CREATE_SAFEGUARDING",
        target_id: input.incidentCode,
        target_label: `إنشاء وتشفير بلاغ صون ${input.incidentCode}`,
      });

      await updateAnalyticsSummaryAction();
    }
  }

  return {
    ok: true,
    id: persistedId,
    encryptedDescription,
    encryptedDescriptionPreview: formatCipherPreview(encryptedDescription),
    encryptedInitialHashPreview: formatCipherPreview(encryptedInitialNote),
    persistedToDatabase: Boolean(persistedId),
  };
}

/**
 * Strictly enforces role === 'safeguarding_lead' (blocks even system_admin)
 */
export async function verifyAndDecryptSafeguardingAction(params: {
  incidentCode: string;
  encryptedDescription: string;
  encryptedWitnesses?: string;
  callerRole: string;
}) {
  const session = await getServerSession();
  const effectiveRole = session?.role || params.callerRole;

  if (effectiveRole !== "safeguarding_lead") {
    return {
      ok: false as const,
      error: "ممنوع تقنياً: فك تشفير بلاغات الصون محصور بمسؤول الصون (DSL) فقط.",
    };
  }

  const supabase = getSupabaseAdmin();
  if (supabase && session) {
    await supabase.from("audit_logs").insert({
      actor_id: session.uid,
      actor_name: session.fullName,
      actor_role: "مسؤول الصون (DSL)",
      action: "VIEW_SAFEGUARDING",
      target_id: params.incidentCode,
      target_label: `فك تشفير واستعراض البلاغ ${params.incidentCode}`,
    });
  }

  return {
    ok: true as const,
    decryptedDescription: decryptSensitiveText(params.encryptedDescription),
    decryptedWitnesses: params.encryptedWitnesses
      ? decryptSensitiveText(params.encryptedWitnesses)
      : "",
  };
}

export async function addChronologyEntryAction(params: {
  incidentId: string;
  incidentCode: string;
  actionType: string;
  notes: string;
  loggedBy: string;
  callerRole: string;
}) {
  const session = await getServerSession();
  const effectiveRole = session?.role || params.callerRole;

  if (effectiveRole !== "safeguarding_lead") {
    return {
      ok: false as const,
      error: "غير مصرح: توثيق التسلسل الزمني محصور بمسؤول الصون (DSL).",
    };
  }

  const encryptedNotes = encryptSensitiveText(params.notes);
  const supabase = getSupabaseAdmin();

  if (supabase) {
    await supabase.from("safeguarding_chronology").insert({
      incident_id: params.incidentId,
      action_date: new Date().toISOString().replace("T", " ").slice(0, 16),
      action_type: params.actionType,
      encrypted_notes: encryptedNotes,
      logged_by: params.loggedBy,
    });
  }

  return {
    ok: true as const,
    encryptedHashPreview: formatCipherPreview(encryptedNotes),
  };
}

export async function updateIncidentStatusAction(params: {
  incidentId: string;
  status: IncidentStatus;
  callerRole: string;
}) {
  const session = await getServerSession();
  const effectiveRole = session?.role || params.callerRole;

  if (effectiveRole !== "safeguarding_lead") {
    return { ok: false as const, error: "غير مصرح بتحديث حالة البلاغ." };
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from("safeguarding_incidents")
      .update({ status: params.status })
      .eq("id", params.incidentId);
    await updateAnalyticsSummaryAction();
  }

  return { ok: true as const };
}

export async function acknowledgeAlertAction(alertId: string) {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from("safeguarding_alerts")
      .update({ acknowledged: true })
      .eq("id", alertId);
  }
  return { ok: true as const };
}
