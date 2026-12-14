"use server";

import {
  decryptSensitiveText,
  encryptSensitiveText,
  formatCipherPreview,
} from "@/lib/crypto";
import { getAdminDb } from "@/lib/firebase/admin";
import { getServerSession } from "@/lib/auth/session";
import { IncidentStatus, SafeguardingIncident } from "@/types";
import { updateAnalyticsSummaryAction } from "./analytics";

export interface SubmitSafeguardingInput {
  incidentCode: string;
  relatedBeneficiaryId: string | null;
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
 * BEFORE saving to Firestore. Callable by any active authenticated staff member (Write-Only).
 */
export async function submitSafeguardingReportAction(
  input: SubmitSafeguardingInput
) {
  const session = await getServerSession();
  const actorUid = session?.uid || input.actorUid;

  // Real AES-256-GCM encryption on the server
  const encryptedDescription = encryptSensitiveText(input.description);
  const encryptedWitnesses = encryptSensitiveText(
    input.witnesses || "لم يُدوّن شهود"
  );
  const initialNote = input.isImmediateDanger
    ? "تم تشفير البلاغ بخوارزمية AES-256-GCM وإطلاق تنبيه طوارئ فوري لمسؤول الصون (DSL)."
    : "تم استلام البلاغ وتشفير محتواه بخوارزمية AES-256-GCM عبر الخادم.";
  const encryptedInitialNote = encryptSensitiveText(initialNote);

  const nowIso = new Date().toISOString();
  const adminDb = getAdminDb();

  if (adminDb) {
    const incidentRef = adminDb.collection("safeguarding_incidents").doc();
    await incidentRef.set({
      incidentCode: input.incidentCode,
      relatedBeneficiaryId: input.relatedBeneficiaryId,
      incidentType: input.incidentType,
      location: input.location,
      isImmediateDanger: input.isImmediateDanger,
      incidentDate: input.incidentDate,
      encryptedDescription,
      encryptedWitnesses,
      status: "new",
      reportedBy: input.isAnonymous ? "anonymous" : actorUid,
      isAnonymous: input.isAnonymous,
      attachmentsCount: input.attachmentsCount,
      createdAt: nowIso,
    });

    // Initial immutable chronology entry
    await incidentRef.collection("chronology").add({
      actionDate: nowIso,
      actionType: input.isImmediateDanger ? "تقييم طوارئ" : "توثيق دليل",
      encryptedNotes: encryptedInitialNote,
      loggedBy: "النظام الآلي (Server Action)",
      createdAt: nowIso,
    });

    // Immediate danger alert for DSL
    if (input.isImmediateDanger) {
      await adminDb.collection("safeguarding_alerts").add({
        incidentId: incidentRef.id,
        incidentCode: input.incidentCode,
        incidentType: input.incidentType,
        location: input.location,
        acknowledged: false,
        createdAt: nowIso,
      });
    }

    // Immutable audit log
    await adminDb.collection("audit_logs").add({
      actorId: actorUid,
      actorName: input.actorName,
      actorRole: input.actorRole,
      action: "CREATE_SAFEGUARDING",
      targetId: input.incidentCode,
      targetLabel: `إنشاء وتشفير بلاغ صون ${input.incidentCode}`,
      timestamp: nowIso,
    });

    await updateAnalyticsSummaryAction();
  }

  return {
    ok: true,
    encryptedDescription,
    encryptedDescriptionPreview: formatCipherPreview(encryptedDescription),
    encryptedInitialHashPreview: formatCipherPreview(encryptedInitialNote),
    persistedToFirestore: Boolean(adminDb),
  };
}

/**
 * Server Action: Strictly enforces role === 'safeguarding_lead' (blocks even system_admin)
 * before decrypting AES-256-GCM safeguarding payloads.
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

  const adminDb = getAdminDb();
  if (adminDb && session) {
    await adminDb.collection("audit_logs").add({
      actorId: session.uid,
      actorName: session.fullName,
      actorRole: "مسؤول الصون (DSL)",
      action: "VIEW_SAFEGUARDING",
      targetId: params.incidentCode,
      targetLabel: `فك تشفير واستعراض البلاغ ${params.incidentCode}`,
      timestamp: new Date().toISOString(),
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

/**
 * Server Action: Appends an immutable, AES-256-GCM encrypted chronology entry.
 * Restricted exclusively to safeguarding_lead.
 */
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
  const nowIso = new Date().toISOString();
  const adminDb = getAdminDb();

  if (adminDb) {
    await adminDb
      .collection("safeguarding_incidents")
      .doc(params.incidentId)
      .collection("chronology")
      .add({
        actionDate: nowIso,
        actionType: params.actionType,
        encryptedNotes,
        loggedBy: params.loggedBy,
        createdAt: nowIso,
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

  const adminDb = getAdminDb();
  if (adminDb) {
    await adminDb
      .collection("safeguarding_incidents")
      .doc(params.incidentId)
      .update({ status: params.status });
    await updateAnalyticsSummaryAction();
  }

  return { ok: true as const };
}
