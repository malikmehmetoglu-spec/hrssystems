export type UserRole =
  | "case_worker"
  | "case_supervisor"
  | "safeguarding_lead"
  | "meal_officer"
  | "system_admin";

export interface AppUser {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  roleLabel: string;
  department: string;
  isActive: boolean;
  avatarInitials: string;
  createdAt: string;
}

export type CaseStage =
  | "intake"
  | "assessment"
  | "care_plan"
  | "followup"
  | "closed";

export type RiskLevel = "high" | "medium" | "low";

export interface Assessment {
  id: string;
  assessmentDate: string;
  riskFactors: string[];
  calculatedRiskLevel: RiskLevel;
  notes: string;
  createdBy: string;
}

export interface CarePlanItem {
  id: string;
  domain: "نفسي" | "تعليمي" | "صحي" | "قانوني";
  goal: string;
  actions: string;
  targetDate: string;
  status: "pending" | "in_progress" | "completed";
}

export interface FollowUpSession {
  id: string;
  sessionDate: string;
  sessionType: "office" | "home_visit" | "phone" | "online";
  summary: string;
  nextSteps: string;
  createdBy: string;
  createdAt: string;
}

export interface Referral {
  id: string;
  referralDate: string;
  targetOrganization: string;
  serviceType: string;
  status: "sent" | "accepted" | "completed" | "rejected";
  notes: string;
}

export interface AttachmentItem {
  id: string;
  fileName: string;
  category: "هوية ووثائق" | "تقرير طبي" | "موافقة ولي أمر" | "تقرير مدرسي" | "أخرى";
  fileSize: string;
  uploadedAt: string;
  uploadedBy: string;
  fileType: "pdf" | "image";
}

export interface HouseholdMember {
  name: string;
  relationship: string;
  age: number;
  notes?: string;
}

export interface Beneficiary {
  id: string;
  caseCode: string;
  fullName: string;
  dateOfBirth: string;
  age: number;
  gender: "male" | "female";
  nationalId?: string;
  location: {
    governorate: string;
    area: string;
    addressDetails: string;
  };
  caregiver: {
    name: string;
    relationship: string;
    phone: string;
  };
  householdMembers: HouseholdMember[];
  stage: CaseStage;
  riskLevel: RiskLevel;
  assignedTo: string;
  assignedToName: string;
  supervisorId: string;
  supervisorName: string;
  createdAt: string;
  updatedAt: string;
  assessments: Assessment[];
  carePlans: CarePlanItem[];
  sessions: FollowUpSession[];
  referrals: Referral[];
  attachments: AttachmentItem[];
}

export type IncidentStatus =
  | "new"
  | "under_investigation"
  | "action_taken"
  | "closed";

export interface ChronologyEntry {
  id: string;
  actionDate: string;
  actionType: "مقابلة" | "تواصل خارجي" | "تقييم طوارئ" | "قرار إداري" | "توثيق دليل";
  decryptedNotes: string;
  encryptedHashPreview: string;
  loggedBy: string;
  createdAt: string;
}

export interface SafeguardingIncident {
  id: string;
  incidentCode: string;
  relatedBeneficiaryId: string | null;
  relatedBeneficiaryCode?: string;
  relatedBeneficiaryName?: string;
  incidentType:
    | "إساءة جسدية"
    | "إهمال"
    | "استغلال"
    | "تنمر"
    | "انتهاك مدونة سلوك من موظف"
    | "أخرى";
  location: string;
  isImmediateDanger: boolean;
  incidentDate: string;
  decryptedDescription: string;
  encryptedDescriptionPreview: string;
  decryptedWitnesses: string;
  status: IncidentStatus;
  reportedBy: string;
  reportedByName: string;
  isAnonymous: boolean;
  attachmentsCount: number;
  createdAt: string;
  chronology: ChronologyEntry[];
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action:
    | "VIEW_CASE"
    | "EDIT_CASE"
    | "SOFT_DELETE_CASE"
    | "VIEW_SAFEGUARDING"
    | "EXPORT_REPORT"
    | "CREATE_SAFEGUARDING"
    | "ADMIN_USER_CREATE"
    | "ADMIN_ROLE_UPDATE"
    | "ADMIN_CONFIG_UPDATE";
  targetId: string;
  targetLabel: string;
  timestamp: string;
}

export interface SystemDropdownsConfig {
  governorates: string[];
  incidentTypes: string[];
  carePlanDomains: string[];
  attachmentCategories: string[];
  partnerOrganizations: string[];
}

export interface UrgentAlert {
  id: string;
  incidentId: string;
  incidentCode: string;
  incidentType: string;
  location: string;
  createdAt: string;
  acknowledged: boolean;
}

