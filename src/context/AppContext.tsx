"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  AppUser,
  Assessment,
  AttachmentItem,
  AuditLogEntry,
  Beneficiary,
  CarePlanItem,
  CaseStage,
  ChronologyEntry,
  FollowUpSession,
  IncidentStatus,
  Referral,
  SafeguardingIncident,
  SystemDropdownsConfig,
  UrgentAlert,
  UserRole,
} from "@/types";
import { MOCK_USERS, ROLE_META } from "@/data/mock-data";
import {
  acknowledgeAlertAction,
  addChronologyEntryAction,
  submitSafeguardingReportAction,
  updateIncidentStatusAction,
} from "@/app/actions/safeguarding";
import {
  addAssessmentAction,
  addAttachmentAction,
  addCarePlanAction,
  addReferralAction,
  addSessionAction,
  createBeneficiaryAction,
  softDeleteBeneficiaryAction,
  updateBeneficiaryStageAction,
  updateCarePlanStatusAction,
} from "@/app/actions/cases";
import {
  createEmployeeAccountAction,
  saveDropdownConfigAction,
  toggleEmployeeActiveAction,
  updateEmployeeRoleAction,
} from "@/app/actions/admin";
import { loadWorkspaceFromSupabaseAction } from "@/app/actions/bootstrap";

export type ActiveSection =
  | "dashboard"
  | "cases"
  | "case_detail"
  | "safeguarding"
  | "meal"
  | "admin";

export const DEFAULT_DROPDOWNS_CONFIG: SystemDropdownsConfig = {
  governorates: [
    "دمشق",
    "ريف دمشق",
    "حلب",
    "حمص",
    "حماة",
    "اللاذقية",
    "طرطوس",
    "إدلب",
    "درعا",
    "السويداء",
    "دير الزور",
    "الحسكة",
    "الرقة",
    "القنيطرة",
  ],
  incidentTypes: [
    "إساءة جسدية",
    "إهمال",
    "استغلال",
    "تنمر",
    "انتهاك مدونة سلوك من موظف",
    "أخرى",
  ],
  carePlanDomains: ["نفسي", "تعليمي", "صحي", "قانوني"],
  attachmentCategories: [
    "موافقة ولي أمر",
    "هوية ووثائق",
    "تقرير طبي",
    "تقرير مدرسي",
    "أخرى",
  ],
  partnerOrganizations: [
    "مركز الأمل للدعم النفسي للطفولة",
    "عيادة الرعاية الصحية المجتمعية",
    "وحدة المساعدة القانونية لحماية الطفل",
    "نادي الدعم التعليمي المجتمعي",
  ],
};

interface AppContextValue {
  isAuthenticated: boolean;
  authChecking: boolean;
  currentUser: AppUser;
  users: AppUser[];
  loginWithCredentials: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  addEmployee: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: UserRole;
    department: string;
  }) => Promise<boolean>;
  toggleUserActive: (uid: string) => void;
  updateUserRole: (uid: string, role: UserRole) => void;

  dropdownConfig: SystemDropdownsConfig;
  updateDropdownConfig: (next: SystemDropdownsConfig) => void;

  activeSection: ActiveSection;
  setActiveSection: (section: ActiveSection) => void;
  selectedBeneficiaryId: string | null;
  openCaseTabIds: string[];
  openBeneficiary: (id: string) => void;
  closeBeneficiaryTab: (id: string) => void;

  beneficiaries: Beneficiary[];
  visibleBeneficiaries: Beneficiary[];
  addBeneficiary: (
    data: Omit<
      Beneficiary,
      | "id"
      | "caseCode"
      | "createdAt"
      | "updatedAt"
      | "assessments"
      | "carePlans"
      | "sessions"
      | "referrals"
      | "attachments"
    >
  ) => Beneficiary;
  updateBeneficiaryStage: (id: string, stage: CaseStage) => void;
  softDeleteBeneficiary: (id: string) => void;
  reassignBeneficiary: (id: string, assignedTo: string, assignedToName: string) => void;
  addAssessment: (beneficiaryId: string, assessment: Omit<Assessment, "id">) => void;
  addCarePlanItem: (beneficiaryId: string, item: Omit<CarePlanItem, "id">) => void;
  toggleCarePlanStatus: (beneficiaryId: string, planId: string) => void;
  addSession: (beneficiaryId: string, session: Omit<FollowUpSession, "id" | "createdAt">) => void;
  addReferral: (beneficiaryId: string, referral: Omit<Referral, "id">) => void;
  addAttachment: (beneficiaryId: string, attachment: Omit<AttachmentItem, "id" | "uploadedAt">) => void;

  incidents: SafeguardingIncident[];
  urgentAlerts: UrgentAlert[];
  acknowledgeAlert: (alertId: string) => void;
  createSafeguardingIncident: (payload: {
    relatedBeneficiaryId: string | null;
    incidentType: SafeguardingIncident["incidentType"];
    location: string;
    isImmediateDanger: boolean;
    incidentDate: string;
    description: string;
    witnesses: string;
    isAnonymous: boolean;
    attachmentsCount: number;
  }) => Promise<SafeguardingIncident>;
  updateIncidentStatus: (incidentId: string, status: IncidentStatus) => void;
  addChronologyEntry: (
    incidentId: string,
    entry: Omit<ChronologyEntry, "id" | "createdAt" | "encryptedHashPreview">
  ) => void;

  auditLogs: AuditLogEntry[];
  logAudit: (
    action: AuditLogEntry["action"],
    targetId: string,
    targetLabel: string
  ) => void;

  quickReportOpen: boolean;
  quickReportBeneficiaryId: string | null;
  openQuickReport: (beneficiaryId?: string | null) => void;
  closeQuickReport: () => void;

  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (val: boolean) => void;

  isOfflineMode: boolean;
  setIsOfflineMode: (val: boolean) => void;
  dbStatus: "loading" | "connected" | "needs_schema" | "unconfigured";
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function nowFormatted() {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

function defaultSectionForRole(role: UserRole): ActiveSection {
  if (role === "safeguarding_lead") return "safeguarding";
  if (role === "meal_officer") return "meal";
  if (role === "system_admin") return "admin";
  return "dashboard";
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [users, setUsers] = useState<AppUser[]>(MOCK_USERS);
  const [currentUser, setCurrentUser] = useState<AppUser>(MOCK_USERS[0]);
  const [dropdownConfig, setDropdownConfig] = useState<SystemDropdownsConfig>(
    DEFAULT_DROPDOWNS_CONFIG
  );
  const [activeSection, setActiveSection] = useState<ActiveSection>("dashboard");
  const [selectedBeneficiaryId, setSelectedBeneficiaryId] = useState<string | null>(
    null
  );
  const [openCaseTabIds, setOpenCaseTabIds] = useState<string[]>([]);

  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [deletedBeneficiaryIds, setDeletedBeneficiaryIds] = useState<string[]>([]);
  const [incidents, setIncidents] = useState<SafeguardingIncident[]>([]);
  const [urgentAlerts, setUrgentAlerts] = useState<UrgentAlert[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [quickReportOpen, setQuickReportOpen] = useState(false);
  const [quickReportBeneficiaryId, setQuickReportBeneficiaryId] = useState<
    string | null
  >(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [dbStatus, setDbStatus] = useState<
    "loading" | "connected" | "needs_schema" | "unconfigured"
  >("loading");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // 1. Check real HTTP-Only session cookie on initial page load
  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/session")
      .then((r) => r.json())
      .then((data: { authenticated?: boolean; user?: AppUser | null }) => {
        if (cancelled) return;
        if (data.authenticated && data.user) {
          setCurrentUser(data.user);
          setActiveSection(defaultSectionForRole(data.user.role));
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsAuthenticated(false);
      })
      .finally(() => {
        if (!cancelled) setAuthChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Load live workspace from Supabase PostgreSQL ONLY after real authentication
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    void loadWorkspaceFromSupabaseAction(currentUser.role).then((res) => {
      if (cancelled) return;
      if (res.status === "connected") {
        setDbStatus("connected");
        if (res.users.length > 0) {
          setUsers(res.users);
        }
        if (res.dropdownConfig) setDropdownConfig(res.dropdownConfig);
        setBeneficiaries(res.beneficiaries);
        if (res.beneficiaries.length > 0) {
          setSelectedBeneficiaryId((prev) => prev || res.beneficiaries[0].id);
        } else {
          setSelectedBeneficiaryId(null);
          setOpenCaseTabIds([]);
        }
        if (currentUser.role === "safeguarding_lead") {
          setIncidents(res.incidents);
          setUrgentAlerts(res.urgentAlerts);
        } else {
          setIncidents([]);
          setUrgentAlerts([]);
        }
        setAuditLogs(res.auditLogs);
      } else {
        setDbStatus(res.status);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, currentUser]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const logAudit = (
    action: AuditLogEntry["action"],
    targetId: string,
    targetLabel: string
  ) => {
    const newEntry: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      actorId: currentUser.uid,
      actorName: currentUser.fullName,
      actorRole: currentUser.roleLabel,
      action,
      targetId,
      targetLabel,
      timestamp: nowFormatted(),
    };
    setAuditLogs((prev) => [newEntry, ...prev]);
  };

  const loginWithCredentials: AppContextValue["loginWithCredentials"] = async (
    email,
    password
  ) => {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        user?: AppUser;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.user) {
        return {
          ok: false,
          error: data.error || "البريد الإلكتروني أو كلمة المرور غير صحيحة",
        };
      }
      setCurrentUser(data.user);
      setActiveSection(defaultSectionForRole(data.user.role));
      setIsAuthenticated(true);
      return { ok: true };
    } catch {
      return { ok: false, error: "تعذر الاتصال بالخادم، يرجى المحاولة مجدداً" };
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
    setBeneficiaries([]);
    setIncidents([]);
    setUrgentAlerts([]);
    setOpenCaseTabIds([]);
    setSelectedBeneficiaryId(null);
    void fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
  };

  const addEmployee: AppContextValue["addEmployee"] = async (payload) => {
    const res = await createEmployeeAccountAction({
      ...payload,
      callerRole: currentUser.role,
    });
    if (!res.ok) {
      showToast(res.error);
      return false;
    }
    setUsers((prev) => [res.user, ...prev]);
    logAudit(
      "ADMIN_USER_CREATE",
      res.user.uid,
      `إنشاء حساب موظف جديد: ${res.user.fullName} (${res.user.roleLabel})`
    );
    showToast(`تم إنشاء حساب ${res.user.fullName} بصلاحية ${res.user.roleLabel}`);
    return true;
  };

  const toggleUserActive = (uid: string) => {
    const target = users.find((u) => u.uid === uid);
    if (!target) return;
    const nextActive = !target.isActive;
    setUsers((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, isActive: nextActive } : u))
    );
    void toggleEmployeeActiveAction({
      uid,
      isActive: nextActive,
      callerRole: currentUser.role,
    });
    showToast(
      nextActive ? "تم تفعيل حساب المستخدم بنجاح" : "تم تجميد حساب المستخدم"
    );
  };

  const updateUserRole = (uid: string, role: UserRole) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.uid === uid ? { ...u, role, roleLabel: ROLE_META[role].label } : u
      )
    );
    void updateEmployeeRoleAction({
      uid,
      role,
      callerRole: currentUser.role,
    });
    logAudit(
      "ADMIN_ROLE_UPDATE",
      uid,
      `تعديل الدور الوظيفي إلى ${ROLE_META[role].label}`
    );
    showToast(`تم تعديل الدور الوظيفي إلى: ${ROLE_META[role].label}`);
  };

  const updateDropdownConfig = (next: SystemDropdownsConfig) => {
    setDropdownConfig(next);
    void saveDropdownConfigAction({
      config: next,
      callerRole: currentUser.role,
    });
    logAudit(
      "ADMIN_CONFIG_UPDATE",
      "system_config/dropdowns",
      "تحديث القوائم المنسدلة وإعدادات النظام"
    );
    showToast("تم حفظ وتعميم القوائم المنسدلة على النظام");
  };

  const activeBeneficiaries = beneficiaries.filter(
    (b) => !deletedBeneficiaryIds.includes(b.id)
  );

  const visibleBeneficiaries = activeBeneficiaries.filter((b) => {
    if (currentUser.role === "case_worker") {
      return b.assignedTo === currentUser.uid;
    }
    if (
      currentUser.role === "case_supervisor" ||
      currentUser.role === "safeguarding_lead"
    ) {
      return true;
    }
    return false;
  });

  const openBeneficiary = (id: string) => {
    setSelectedBeneficiaryId(id);
    setOpenCaseTabIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setActiveSection("case_detail");
    const ben = beneficiaries.find((b) => b.id === id);
    if (ben) {
      logAudit("VIEW_CASE", ben.caseCode, `فتح سجل الحالة ${ben.caseCode}`);
    }
  };

  const closeBeneficiaryTab = (id: string) => {
    setOpenCaseTabIds((prev) => {
      const next = prev.filter((item) => item !== id);
      if (selectedBeneficiaryId === id && activeSection === "case_detail") {
        if (next.length > 0) {
          setSelectedBeneficiaryId(next[next.length - 1]);
        } else {
          setActiveSection("cases");
        }
      }
      return next;
    });
  };

  const addBeneficiary: AppContextValue["addBeneficiary"] = (data) => {
    const nextNum = String(beneficiaries.length + 1).padStart(4, "0");
    const tempId = `ben-${Date.now()}`;
    const created: Beneficiary = {
      ...data,
      id: tempId,
      caseCode: `CH-2026-${nextNum}`,
      createdAt: nowFormatted().split(" ")[0],
      updatedAt: nowFormatted().split(" ")[0],
      assessments: [],
      carePlans: [],
      sessions: [],
      referrals: [],
      attachments: [],
    };
    setBeneficiaries((prev) => [created, ...prev]);
    setOpenCaseTabIds((prev) => [...prev, created.id]);

    void createBeneficiaryAction({
      beneficiary: {
        id: created.id,
        caseCode: created.caseCode,
        fullName: created.fullName,
        dateOfBirth: created.dateOfBirth,
        age: created.age,
        gender: created.gender,
        nationalId: created.nationalId,
        location: created.location,
        caregiver: created.caregiver,
        householdMembers: created.householdMembers,
        stage: created.stage,
        riskLevel: created.riskLevel,
        assignedTo: created.assignedTo,
        assignedToName: created.assignedToName,
        supervisorId: created.supervisorId,
        supervisorName: created.supervisorName,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
      },
      callerRole: currentUser.role,
    }).then((res) => {
      if (res.ok && res.id && res.id !== tempId) {
        const realId = res.id;
        setBeneficiaries((prev) =>
          prev.map((b) => (b.id === tempId ? { ...b, id: realId } : b))
        );
        setSelectedBeneficiaryId((prev) => (prev === tempId ? realId : prev));
        setOpenCaseTabIds((prev) =>
          prev.map((id) => (id === tempId ? realId : id))
        );
      }
    });

    logAudit("EDIT_CASE", created.caseCode, `إنشاء سجل حالة جديد ${created.caseCode}`);
    showToast(`تم قيد ملف الحالة الجديد برقم ${created.caseCode}`);
    return created;
  };

  const updateBeneficiaryStage = (id: string, stage: CaseStage) => {
    if (stage === "closed" && currentUser.role !== "case_supervisor") {
      showToast(
        "إغلاق الحالة النهائي يتطلب اعتماد مشرف إدارة الحالات (case_supervisor)"
      );
      return;
    }

    const ben = beneficiaries.find((b) => b.id === id);
    setBeneficiaries((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, stage, updatedAt: nowFormatted().split(" ")[0] } : b
      )
    );
    if (ben) {
      void updateBeneficiaryStageAction({
        beneficiaryId: id,
        caseCode: ben.caseCode,
        stage,
        callerRole: currentUser.role,
      });
      logAudit("EDIT_CASE", ben.caseCode, `ترقية مسار الحالة إلى ${stage}`);
    }
    showToast("تم اعتماد انتقال المرحلة في مسار الحالة");
  };

  const softDeleteBeneficiary = (id: string) => {
    if (currentUser.role !== "case_supervisor") {
      showToast("الأرشفة (Soft Delete) محصورة بمشرف إدارة الحالات");
      return;
    }
    const ben = beneficiaries.find((b) => b.id === id);
    setDeletedBeneficiaryIds((prev) => [...prev, id]);
    closeBeneficiaryTab(id);
    if (ben) {
      void softDeleteBeneficiaryAction({
        beneficiaryId: id,
        caseCode: ben.caseCode,
        callerRole: currentUser.role,
      });
      logAudit(
        "SOFT_DELETE_CASE",
        ben.caseCode,
        `أرشفة ملف الحالة (Soft Delete) ${ben.caseCode}`
      );
    }
    showToast("تمت أرشفة الملف بنجاح (Soft Delete — السجل محفوظ للتدقيق)");
  };

  const reassignBeneficiary = (
    id: string,
    assignedTo: string,
    assignedToName: string
  ) => {
    setBeneficiaries((prev) =>
      prev.map((b) =>
        b.id === id
          ? { ...b, assignedTo, assignedToName, updatedAt: nowFormatted().split(" ")[0] }
          : b
      )
    );
    showToast(`تم تحويل مسؤولية الملف إلى: ${assignedToName}`);
  };

  const addAssessment = (
    beneficiaryId: string,
    assessment: Omit<Assessment, "id">
  ) => {
    setBeneficiaries((prev) =>
      prev.map((b) =>
        b.id === beneficiaryId
          ? {
              ...b,
              riskLevel: assessment.calculatedRiskLevel,
              assessments: [{ ...assessment, id: `asm-${Date.now()}` }, ...b.assessments],
              updatedAt: nowFormatted().split(" ")[0],
            }
          : b
      )
    );
    void addAssessmentAction({ beneficiaryId, assessment });
    showToast("تم اعتماد التقييم وحفظه في Supabase");
  };

  const addCarePlanItem = (
    beneficiaryId: string,
    item: Omit<CarePlanItem, "id">
  ) => {
    setBeneficiaries((prev) =>
      prev.map((b) =>
        b.id === beneficiaryId
          ? {
              ...b,
              carePlans: [{ ...item, id: `cp-${Date.now()}` }, ...b.carePlans],
              updatedAt: nowFormatted().split(" ")[0],
            }
          : b
      )
    );
    void addCarePlanAction({ beneficiaryId, item });
    showToast("تم إدراج هدف التدخل وحفظه في خطة الرعاية");
  };

  const toggleCarePlanStatus = (beneficiaryId: string, planId: string) => {
    const cycle: Record<CarePlanItem["status"], CarePlanItem["status"]> = {
      pending: "in_progress",
      in_progress: "completed",
      completed: "pending",
    };
    const ben = beneficiaries.find((b) => b.id === beneficiaryId);
    const plan = ben?.carePlans.find((p) => p.id === planId);
    const nextStatus = plan ? cycle[plan.status] : "in_progress";
    setBeneficiaries((prev) =>
      prev.map((b) =>
        b.id === beneficiaryId
          ? {
              ...b,
              carePlans: b.carePlans.map((p) =>
                p.id === planId ? { ...p, status: nextStatus } : p
              ),
            }
          : b
      )
    );
    void updateCarePlanStatusAction({ planId, status: nextStatus });
  };

  const addSession = (
    beneficiaryId: string,
    session: Omit<FollowUpSession, "id" | "createdAt">
  ) => {
    setBeneficiaries((prev) =>
      prev.map((b) =>
        b.id === beneficiaryId
          ? {
              ...b,
              sessions: [
                { ...session, id: `ses-${Date.now()}`, createdAt: nowFormatted() },
                ...b.sessions,
              ],
              updatedAt: nowFormatted().split(" ")[0],
            }
          : b
      )
    );
    void addSessionAction({ beneficiaryId, session });
    showToast("تم تدوين محضر جلسة المتابعة وحفظه");
  };

  const addReferral = (
    beneficiaryId: string,
    referral: Omit<Referral, "id">
  ) => {
    setBeneficiaries((prev) =>
      prev.map((b) =>
        b.id === beneficiaryId
          ? {
              ...b,
              referrals: [{ ...referral, id: `ref-${Date.now()}` }, ...b.referrals],
              updatedAt: nowFormatted().split(" ")[0],
            }
          : b
      )
    );
    void addReferralAction({ beneficiaryId, referral });
    showToast("تم قيد مذكرة الإحالة وحفظها");
  };

  const addAttachment = (
    beneficiaryId: string,
    attachment: Omit<AttachmentItem, "id" | "uploadedAt">
  ) => {
    setBeneficiaries((prev) =>
      prev.map((b) =>
        b.id === beneficiaryId
          ? {
              ...b,
              attachments: [
                {
                  ...attachment,
                  id: `att-${Date.now()}`,
                  uploadedAt: nowFormatted().split(" ")[0],
                },
                ...b.attachments,
              ],
            }
          : b
      )
    );
    void addAttachmentAction({ beneficiaryId, attachment });
    showToast("تم حفظ الوثيقة المرفقة في قاعدة البيانات");
  };

  const acknowledgeAlert = (alertId: string) => {
    setUrgentAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a))
    );
    void acknowledgeAlertAction(alertId);
  };

  const createSafeguardingIncident: AppContextValue["createSafeguardingIncident"] = async (
    payload
  ) => {
    const nextNum = String(incidents.length + 15).padStart(4, "0");
    const incidentCode = `SG-2026-${nextNum}`;
    const relatedBen = payload.relatedBeneficiaryId
      ? beneficiaries.find((b) => b.id === payload.relatedBeneficiaryId)
      : null;

    // Execute real Server Action with Node.js AES-256-GCM encryption
    const serverRes = await submitSafeguardingReportAction({
      incidentCode,
      relatedBeneficiaryId: payload.relatedBeneficiaryId,
      incidentType: payload.incidentType,
      location: payload.location,
      isImmediateDanger: payload.isImmediateDanger,
      incidentDate: payload.incidentDate,
      description: payload.description,
      witnesses: payload.witnesses,
      isAnonymous: payload.isAnonymous,
      attachmentsCount: payload.attachmentsCount,
      actorUid: currentUser.uid,
      actorName: currentUser.fullName,
      actorRole: currentUser.roleLabel,
    });

    const created: SafeguardingIncident = {
      id: `sg-${Date.now()}`,
      incidentCode,
      relatedBeneficiaryId: payload.relatedBeneficiaryId,
      relatedBeneficiaryCode: relatedBen?.caseCode,
      relatedBeneficiaryName: relatedBen?.fullName,
      incidentType: payload.incidentType,
      location: payload.location,
      isImmediateDanger: payload.isImmediateDanger,
      incidentDate: payload.incidentDate,
      decryptedDescription: payload.description,
      encryptedDescriptionPreview: serverRes.encryptedDescriptionPreview,
      decryptedWitnesses: payload.witnesses || "لم يُدوّن شهود",
      status: "new",
      reportedBy: payload.isAnonymous ? "anonymous" : currentUser.uid,
      reportedByName: payload.isAnonymous
        ? "مبلّغ محجوب الهوية"
        : currentUser.fullName,
      isAnonymous: payload.isAnonymous,
      attachmentsCount: payload.attachmentsCount,
      createdAt: nowFormatted(),
      chronology: [
        {
          id: `chr-${Date.now()}`,
          actionDate: nowFormatted(),
          actionType: payload.isImmediateDanger ? "تقييم طوارئ" : "توثيق دليل",
          decryptedNotes: payload.isImmediateDanger
            ? "تشفير البلاغ عبر Server Action بخوارزمية AES-256-GCM وإطلاق تنبيه طوارئ فوري لمسؤول الصون (DSL)."
            : "تشفير نص الواقعة والشهود بخوارزمية AES-256-GCM وعزل السجل في خزنة الصون.",
          encryptedHashPreview: serverRes.encryptedInitialHashPreview,
          loggedBy: "محرك التشفير الخادمي (AES-256-GCM)",
          createdAt: nowFormatted(),
        },
      ],
    };

    setIncidents((prev) => [created, ...prev]);

    if (payload.isImmediateDanger) {
      setUrgentAlerts((prev) => [
        {
          id: `alrt-${Date.now()}`,
          incidentId: created.id,
          incidentCode: created.incidentCode,
          incidentType: created.incidentType,
          location: created.location,
          createdAt: created.createdAt,
          acknowledged: false,
        },
        ...prev,
      ]);
    }

    logAudit(
      "CREATE_SAFEGUARDING",
      created.incidentCode,
      `إيداع وتشفير بلاغ صون ${created.incidentCode} (AES-256-GCM)`
    );
    showToast(
      `تم تشفير وإيداع البلاغ (${created.incidentCode}) عبر الخادم — عُزل المحتوى تلقائياً عن جلستك`
    );
    return created;
  };

  const updateIncidentStatus = (incidentId: string, status: IncidentStatus) => {
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === incidentId ? { ...inc, status } : inc))
    );
    void updateIncidentStatusAction({
      incidentId,
      status,
      callerRole: currentUser.role,
    });
    showToast("تم تحديث حالة التحقيق في سجل الصون");
  };

  const addChronologyEntry = (
    incidentId: string,
    entry: Omit<ChronologyEntry, "id" | "createdAt" | "encryptedHashPreview">
  ) => {
    const target = incidents.find((i) => i.id === incidentId);
    void addChronologyEntryAction({
      incidentId,
      incidentCode: target?.incidentCode || incidentId,
      actionType: entry.actionType,
      notes: entry.decryptedNotes,
      loggedBy: entry.loggedBy,
      callerRole: currentUser.role,
    }).then((res) => {
      if (!res.ok) {
        showToast(res.error);
        return;
      }
      setIncidents((prev) =>
        prev.map((inc) =>
          inc.id === incidentId
            ? {
                ...inc,
                chronology: [
                  ...inc.chronology,
                  {
                    ...entry,
                    id: `chr-${Date.now()}`,
                    createdAt: nowFormatted(),
                    encryptedHashPreview: res.encryptedHashPreview,
                  },
                ],
              }
            : inc
        )
      );
      showToast("تم تشفير وختم الإجراء في السجل الزمني غير القابل للتعديل");
    });
  };

  const openQuickReport = (beneficiaryId: string | null = null) => {
    setQuickReportBeneficiaryId(beneficiaryId);
    setQuickReportOpen(true);
  };

  const closeQuickReport = () => {
    setQuickReportOpen(false);
    setQuickReportBeneficiaryId(null);
  };

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        authChecking,
        currentUser,
        users,
        loginWithCredentials,
        logout,
        addEmployee,
        toggleUserActive,
        updateUserRole,
        dropdownConfig,
        updateDropdownConfig,
        activeSection,
        setActiveSection,
        selectedBeneficiaryId,
        openCaseTabIds,
        openBeneficiary,
        closeBeneficiaryTab,
        beneficiaries: activeBeneficiaries,
        visibleBeneficiaries,
        addBeneficiary,
        updateBeneficiaryStage,
        softDeleteBeneficiary,
        reassignBeneficiary,
        addAssessment,
        addCarePlanItem,
        toggleCarePlanStatus,
        addSession,
        addReferral,
        addAttachment,
        incidents,
        urgentAlerts,
        acknowledgeAlert,
        createSafeguardingIncident,
        updateIncidentStatus,
        addChronologyEntry,
        auditLogs,
        logAudit,
        quickReportOpen,
        quickReportBeneficiaryId,
        openQuickReport,
        closeQuickReport,
        commandPaletteOpen,
        setCommandPaletteOpen,
        isOfflineMode,
        setIsOfflineMode,
        dbStatus,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
