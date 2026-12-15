"use server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { decryptSensitiveText, formatCipherPreview } from "@/lib/crypto";
import { ROLE_META } from "@/data/mock-data";
import {
  AppUser,
  AuditLogEntry,
  Beneficiary,
  SafeguardingIncident,
  SystemDropdownsConfig,
  UrgentAlert,
  UserRole,
} from "@/types";

export async function loadWorkspaceFromSupabaseAction(callerRole: UserRole) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { status: "unconfigured" as const };
  }

  // Probe profiles table to check if schema.sql has been executed
  const { data: profileRows, error: profileErr } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: true });

  if (profileErr) {
    return {
      status: "needs_schema" as const,
      error: profileErr.message,
    };
  }

  const users: AppUser[] = (profileRows || []).map((row) => ({
    uid: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.role as UserRole,
    roleLabel: ROLE_META[row.role as UserRole]?.label || row.role,
    department: row.department,
    isActive: row.is_active,
    avatarInitials: row.avatar_initials || row.full_name.slice(0, 2),
    createdAt: String(row.created_at || "").split("T")[0],
  }));

  // Load dynamic dropdowns config
  const { data: configRow } = await supabase
    .from("system_config")
    .select("*")
    .eq("id", "dropdowns")
    .maybeSingle();

  const dropdownConfig: SystemDropdownsConfig | null = configRow
    ? {
        governorates: configRow.governorates || [],
        incidentTypes: configRow.incident_types || [],
        carePlanDomains: configRow.care_plan_domains || [],
        attachmentCategories: configRow.attachment_categories || [],
        partnerOrganizations: configRow.partner_organizations || [],
      }
    : null;

  // Load beneficiaries + all 5 sub-tables
  const { data: benRows } = await supabase
    .from("beneficiaries")
    .select(
      `
      *,
      assessments (*),
      care_plans (*),
      follow_up_sessions (*),
      referrals (*),
      attachments (*)
    `
    )
    .eq("is_deleted", false)
    .order("updated_at", { ascending: false });

  const beneficiaries: Beneficiary[] = (benRows || []).map((b) => ({
    id: b.id,
    caseCode: b.case_code,
    fullName: b.full_name,
    dateOfBirth: b.date_of_birth,
    age: b.age,
    gender: b.gender,
    nationalId: b.national_id || undefined,
    location: {
      governorate: b.governorate,
      area: b.area,
      addressDetails: b.address_details || "",
    },
    caregiver: {
      name: b.caregiver_name,
      relationship: b.caregiver_relationship,
      phone: b.caregiver_phone,
    },
    householdMembers: Array.isArray(b.household_members)
      ? b.household_members
      : [],
    stage: b.stage,
    riskLevel: b.risk_level,
    assignedTo: b.assigned_to || "",
    assignedToName: b.assigned_to_name,
    supervisorId: b.supervisor_id || "",
    supervisorName: b.supervisor_name,
    createdAt: String(b.created_at || "").split("T")[0],
    updatedAt: String(b.updated_at || "").split("T")[0],
    assessments: (b.assessments || []).map(
      (a: Record<string, unknown>) => ({
        id: String(a.id),
        assessmentDate: String(a.assessment_date),
        riskFactors: Array.isArray(a.risk_factors)
          ? (a.risk_factors as string[])
          : [],
        calculatedRiskLevel: a.calculated_risk_level as Beneficiary["riskLevel"],
        notes: String(a.notes || ""),
        createdBy: String(a.created_by || ""),
      })
    ),
    carePlans: (b.care_plans || []).map((p: Record<string, unknown>) => ({
      id: String(p.id),
      domain: p.domain as Beneficiary["carePlans"][number]["domain"],
      goal: String(p.goal),
      actions: String(p.actions || ""),
      targetDate: String(p.target_date),
      status: p.status as Beneficiary["carePlans"][number]["status"],
    })),
    sessions: (b.follow_up_sessions || []).map(
      (s: Record<string, unknown>) => ({
        id: String(s.id),
        sessionDate: String(s.session_date),
        sessionType: s.session_type as Beneficiary["sessions"][number]["sessionType"],
        summary: String(s.summary),
        nextSteps: String(s.next_steps || ""),
        createdBy: String(s.created_by || ""),
        createdAt: String(s.created_at || "").replace("T", " ").slice(0, 16),
      })
    ),
    referrals: (b.referrals || []).map((r: Record<string, unknown>) => ({
      id: String(r.id),
      referralDate: String(r.referral_date),
      targetOrganization: String(r.target_organization),
      serviceType: String(r.service_type),
      status: r.status as Beneficiary["referrals"][number]["status"],
      notes: String(r.notes || ""),
    })),
    attachments: (b.attachments || []).map((att: Record<string, unknown>) => ({
      id: String(att.id),
      fileName: String(att.file_name),
      category: att.category as Beneficiary["attachments"][number]["category"],
      fileSize: String(att.file_size),
      uploadedAt: String(att.uploaded_at),
      uploadedBy: String(att.uploaded_by),
      fileType: att.file_type as "pdf" | "image",
    })),
  }));

  // Load Safeguarding Incidents — strictly decrypt ONLY for safeguarding_lead!
  let incidents: SafeguardingIncident[] = [];
  let urgentAlerts: UrgentAlert[] = [];

  if (callerRole === "safeguarding_lead") {
    const { data: incRows } = await supabase
      .from("safeguarding_incidents")
      .select(`*, safeguarding_chronology (*)`)
      .order("created_at", { ascending: false });

    incidents = (incRows || []).map((inc) => ({
      id: inc.id,
      incidentCode: inc.incident_code,
      relatedBeneficiaryId: inc.related_beneficiary_id,
      relatedBeneficiaryCode: inc.related_beneficiary_code || undefined,
      relatedBeneficiaryName: inc.related_beneficiary_name || undefined,
      incidentType: inc.incident_type,
      location: inc.location,
      isImmediateDanger: inc.is_immediate_danger,
      incidentDate: inc.incident_date,
      decryptedDescription: decryptSensitiveText(inc.encrypted_description),
      encryptedDescriptionPreview: formatCipherPreview(inc.encrypted_description),
      decryptedWitnesses: decryptSensitiveText(inc.encrypted_witnesses || ""),
      status: inc.status,
      reportedBy: inc.reported_by,
      reportedByName: inc.reported_by_name,
      isAnonymous: inc.is_anonymous,
      attachmentsCount: inc.attachments_count || 0,
      createdAt: String(inc.created_at || "").replace("T", " ").slice(0, 16),
      chronology: (inc.safeguarding_chronology || []).map(
        (c: Record<string, unknown>) => ({
          id: String(c.id),
          actionDate: String(c.action_date),
          actionType: c.action_type as SafeguardingIncident["chronology"][number]["actionType"],
          decryptedNotes: decryptSensitiveText(String(c.encrypted_notes || "")),
          encryptedHashPreview: formatCipherPreview(String(c.encrypted_notes || "")),
          loggedBy: String(c.logged_by),
          createdAt: String(c.created_at || "").replace("T", " ").slice(0, 16),
        })
      ),
    }));

    const { data: alertRows } = await supabase
      .from("safeguarding_alerts")
      .select("*")
      .order("created_at", { ascending: false });

    urgentAlerts = (alertRows || []).map((a) => ({
      id: a.id,
      incidentId: a.incident_id,
      incidentCode: a.incident_code,
      incidentType: a.incident_type,
      location: a.location,
      createdAt: String(a.created_at || "").replace("T", " ").slice(0, 16),
      acknowledged: a.acknowledged,
    }));
  }

  // Load Audit Logs
  const { data: auditRows } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  const auditLogs: AuditLogEntry[] = (auditRows || []).map((l) => ({
    id: l.id,
    actorId: l.actor_id,
    actorName: l.actor_name,
    actorRole: l.actor_role,
    action: l.action,
    targetId: l.target_id,
    targetLabel: l.target_label,
    timestamp: String(l.created_at || "").replace("T", " ").slice(0, 19),
  }));

  return {
    status: "connected" as const,
    users,
    dropdownConfig,
    beneficiaries,
    incidents,
    urgentAlerts,
    auditLogs,
  };
}
