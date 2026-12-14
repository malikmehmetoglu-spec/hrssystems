"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardList,
  FileText,
  Home,
  MapPin,
  Paperclip,
  Phone,
  Plus,
  Send,
  ShieldAlert,
  Target,
  Upload,
  User,
  Users,
  Video,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { STAGE_META } from "@/data/mock-data";
import { CarePlanItem, FollowUpSession, RiskLevel } from "@/types";
import { compressImageIfNeeded } from "@/lib/image-compress";
import { RiskBadge } from "./CasesListView";
import { cn } from "@/lib/utils";

type TabId =
  | "profile"
  | "assessment"
  | "care_plan"
  | "sessions"
  | "referrals"
  | "attachments";

const RISK_FACTOR_OPTIONS = [
  "انقطاع متكرر عن المدرسة",
  "مؤشرات قلق نفسي أو صدمة سلوكية",
  "عمل أطفال أو استغلال اقتصادي",
  "ضائقة معيشية حادة للأسرة",
  "غياب أو مرض مقدم الرعاية الرئيسي",
  "احتياج صحي أو تغذوي عاجل",
];

export function CaseDetailView() {
  const {
    currentUser,
    beneficiaries,
    selectedBeneficiaryId,
    setActiveSection,
    updateBeneficiaryStage,
    softDeleteBeneficiary,
    addAssessment,
    addCarePlanItem,
    toggleCarePlanStatus,
    addSession,
    addReferral,
    addAttachment,
    openQuickReport,
  } = useApp();

  const [activeTab, setActiveTab] = useState<TabId>("profile");
  const [guidanceExpanded, setGuidanceExpanded] = useState(false);

  const [selectedFactors, setSelectedFactors] = useState<string[]>([]);
  const [assessmentNotes, setAssessmentNotes] = useState("");

  const [planDomain, setPlanDomain] = useState<CarePlanItem["domain"]>("نفسي");
  const [planGoal, setPlanGoal] = useState("");
  const [planActions, setPlanActions] = useState("");
  const [planDate, setPlanDate] = useState("2027-01-30");

  const [sessionType, setSessionType] =
    useState<FollowUpSession["sessionType"]>("home_visit");
  const [sessionDate, setSessionDate] = useState("2026-12-11");
  const [sessionSummary, setSessionSummary] = useState("");
  const [sessionNextSteps, setSessionNextSteps] = useState("");

  const [refOrg, setRefOrg] = useState("");
  const [refService, setRefService] = useState("");
  const [refNotes, setRefNotes] = useState("");

  const [attName, setAttName] = useState("");
  const [attCategory, setAttCategory] = useState<
    "هوية ووثائق" | "تقرير طبي" | "موافقة ولي أمر" | "تقرير مدرسي" | "أخرى"
  >("موافقة ولي أمر");

  const beneficiary = beneficiaries.find((b) => b.id === selectedBeneficiaryId);

  const unifiedTimeline = useMemo(() => {
    if (!beneficiary) return [];
    const items: {
      id: string;
      date: string;
      typeLabel: string;
      title: string;
      tone: "cyan" | "lime" | "orange" | "slate";
    }[] = [];

    beneficiary.sessions.forEach((s) => {
      const tLabel =
        s.sessionType === "home_visit"
          ? "زيارة ميدانية"
          : s.sessionType === "office"
          ? "جلسة مكتبية"
          : s.sessionType === "phone"
          ? "اتصال متابعة"
          : "عن بُعد";
      items.push({
        id: s.id,
        date: s.sessionDate,
        typeLabel: tLabel,
        title: s.summary,
        tone: "cyan",
      });
    });

    beneficiary.assessments.forEach((a) => {
      items.push({
        id: a.id,
        date: a.assessmentDate,
        typeLabel: "تقييم مخاطر",
        title: `تقييم الخطورة (${a.riskFactors.length} مؤشرات مرصودة)`,
        tone: "orange",
      });
    });

    beneficiary.referrals.forEach((r) => {
      items.push({
        id: r.id,
        date: r.referralDate,
        typeLabel: "إحالة خارجية",
        title: `${r.targetOrganization} — ${r.serviceType}`,
        tone: "lime",
      });
    });

    beneficiary.attachments.forEach((att) => {
      items.push({
        id: att.id,
        date: att.uploadedAt,
        typeLabel: "مرفق",
        title: att.fileName,
        tone: "slate",
      });
    });

    return items.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [beneficiary]);

  if (!beneficiary) {
    return (
      <div className="surface-panel p-12 text-center">
        <p className="text-sm text-[#64748b]">لم يتم اختيار ملف طفل.</p>
        <button
          onClick={() => setActiveSection("cases")}
          className="mt-4 h-9 px-5 rounded-xl bg-[#00a8cc] text-white text-xs font-semibold cursor-pointer"
        >
          العودة للحالات
        </button>
      </div>
    );
  }

  const isReadOnly = currentUser.role === "safeguarding_lead";
  const currentStageIndex = STAGE_META.findIndex(
    (s) => s.key === beneficiary.stage
  );
  const nextStage = STAGE_META[currentStageIndex + 1];

  const readinessChecks = [
    {
      label: "استيفاء بيانات الطفل ومقدم الرعاية",
      done: Boolean(beneficiary.fullName && beneficiary.caregiver.phone),
    },
    {
      label: "إتمام التقييم الأولي وتحديد المخاطر",
      done: beneficiary.assessments.length > 0,
    },
    {
      label: "إدراج أهداف خطة التدخل والرعاية",
      done: beneficiary.carePlans.length > 0,
    },
    {
      label: "توثيق جلسات المتابعة الدورية",
      done: beneficiary.sessions.length > 0,
    },
    {
      label: "إرفاق موافقة ولي الأمر والوثائق",
      done: beneficiary.attachments.length > 0,
    },
  ];
  const completedChecksCount = readinessChecks.filter((c) => c.done).length;
  const readinessPct = Math.round(
    (completedChecksCount / readinessChecks.length) * 100
  );

  const tabs: {
    id: TabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    { id: "profile", label: "الملف والأسرة", icon: User },
    {
      id: "assessment",
      label: "التقييم والمخاطر",
      icon: AlertTriangle,
      count: beneficiary.assessments.length,
    },
    {
      id: "care_plan",
      label: "خطة الرعاية",
      icon: Target,
      count: beneficiary.carePlans.length,
    },
    {
      id: "sessions",
      label: "جلسات المتابعة",
      icon: ClipboardList,
      count: beneficiary.sessions.length,
    },
    {
      id: "referrals",
      label: "الإحالات",
      icon: Send,
      count: beneficiary.referrals.length,
    },
    {
      id: "attachments",
      label: "المرفقات",
      icon: Paperclip,
      count: beneficiary.attachments.length,
    },
  ];

  const handleSaveAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFactors.length === 0 && !assessmentNotes.trim()) return;
    const calcRisk: RiskLevel =
      selectedFactors.length >= 3
        ? "high"
        : selectedFactors.length >= 2
        ? "medium"
        : "low";
    addAssessment(beneficiary.id, {
      assessmentDate: "2026-12-11",
      riskFactors:
        selectedFactors.length > 0 ? selectedFactors : ["مراجعة دورية"],
      calculatedRiskLevel: calcRisk,
      notes: assessmentNotes.trim() || "تم توثيق التقييم.",
      createdBy: currentUser.fullName,
    });
    setSelectedFactors([]);
    setAssessmentNotes("");
  };

  const handleSaveCarePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planGoal.trim()) return;
    addCarePlanItem(beneficiary.id, {
      domain: planDomain,
      goal: planGoal.trim(),
      actions: planActions.trim() || "متابعة التنفيذ حسب الخطة",
      targetDate: planDate,
      status: "in_progress",
    });
    setPlanGoal("");
    setPlanActions("");
  };

  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionSummary.trim()) return;
    addSession(beneficiary.id, {
      sessionDate,
      sessionType,
      summary: sessionSummary.trim(),
      nextSteps: sessionNextSteps.trim() || "متابعة دورية",
      createdBy: currentUser.fullName,
    });
    setSessionSummary("");
    setSessionNextSteps("");
  };

  const handleSaveReferral = (e: React.FormEvent) => {
    e.preventDefault();
    if (!refOrg.trim() || !refService.trim()) return;
    addReferral(beneficiary.id, {
      referralDate: "2026-12-11",
      targetOrganization: refOrg.trim(),
      serviceType: refService.trim(),
      status: "sent",
      notes: refNotes.trim() || "تم توجيه الإحالة.",
    });
    setRefOrg("");
    setRefService("");
    setRefNotes("");
  };

  const handleSaveAttachment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!attName.trim()) return;
    addAttachment(beneficiary.id, {
      fileName: attName.trim().endsWith(".pdf")
        ? attName.trim()
        : `${attName.trim()}.pdf`,
      category: attCategory,
      fileSize: "540 KB",
      uploadedBy: currentUser.fullName,
      fileType: "pdf",
    });
    setAttName("");
  };

  const handleRealFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    const { file, sizeLabel } = await compressImageIfNeeded(rawFile);
    addAttachment(beneficiary.id, {
      fileName: file.name,
      category: attCategory,
      fileSize: sizeLabel,
      uploadedBy: currentUser.fullName,
      fileType: file.type.startsWith("image/") ? "image" : "pdf",
    });
    e.target.value = "";
  };

  const circleRadius = 22;
  const circumference = 2 * Math.PI * circleRadius;
  const strokeDashoffset =
    circumference - (readinessPct / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* HERO RECORD HEADER + BOLD CONNECTED STAGE STEPPER */}
      <div className="surface-panel overflow-hidden border-t-[4px] border-t-[#009ec0]">
        {/* Top Row: Identity & Action Group */}
        <div className="p-6 bg-gradient-to-l from-[#e4f7fc]/65 via-white to-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-4">
            <button
              onClick={() => setActiveSection("cases")}
              title="العودة للقائمة"
              className="w-9 h-9 rounded-xl bg-[#f8fafc] hover:bg-[#eef2f6] text-[#475569] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#00b4d8] to-[#007a99] text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-[0_6px_16px_-4px_rgba(0,168,204,0.4)]">
              {beneficiary.fullName.charAt(0)}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-bold text-[#0f172a] tracking-tight">
                  {beneficiary.fullName}
                </h2>
                <RiskBadge level={beneficiary.riskLevel} compact />
                {isReadOnly && (
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    قراءة فقط
                  </span>
                )}
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748b]">
                <span dir="ltr" className="font-semibold text-[#007a99] tabular-nums">
                  {beneficiary.caseCode}
                </span>
                <span>•</span>
                <span>
                  {beneficiary.age} سنوات ({beneficiary.gender === "male" ? "ذكر" : "أنثى"})
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#94a3b8]" />
                  {beneficiary.location.governorate}، {beneficiary.location.area}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#94a3b8]" />
                  <span dir="ltr" className="tabular-nums">
                    {beneficiary.caregiver.phone}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isReadOnly && (
              <button
                onClick={() => setActiveTab("sessions")}
                className="h-9 px-4 rounded-xl bg-[#f1f5f9] hover:bg-[#e2e8f0] text-[#0f172a] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#00a8cc]" />
                <span>توثيق جلسة</span>
              </button>
            )}
            {currentUser.role === "case_supervisor" && (
              <button
                onClick={() => softDeleteBeneficiary(beneficiary.id)}
                className="h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-red-50 text-[#475569] hover:text-red-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                أرشفة (Soft Delete)
              </button>
            )}
            <button
              onClick={() => openQuickReport(beneficiary.id)}
              className="h-9 px-4 rounded-xl bg-[#fef4ec] hover:bg-[#e86f25] text-[#b84a0b] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>إبلاغ صون للطفل</span>
            </button>
          </div>
        </div>

        {/* BOLD HIGH-CONTRAST 5-STAGE PROGRESS STEPPER */}
        <div className="px-6 py-5 bg-[#f4f8fb] border-t border-[#d3dfe9] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-[#3b5263]">
                مسار مراحل الحالة
              </span>
              <button
                onClick={() => setGuidanceExpanded((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#006e88] hover:underline cursor-pointer"
              >
                <span>إرشادات المرحلة ومتطلباتها</span>
                {guidanceExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {!isReadOnly && nextStage && (
              <button
                onClick={() => updateBeneficiaryStage(beneficiary.id, nextStage.key)}
                className="h-8 px-4 rounded-lg bg-[#84b328] hover:bg-[#719b1e] text-white text-xs font-bold shadow-xs inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>الانتقال إلى: {nextStage.shortLabel}</span>
              </button>
            )}
          </div>

          {/* High-Contrast Stage Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {STAGE_META.map((stage, idx) => {
              const isCompleted = idx < currentStageIndex;
              const isCurrent = idx === currentStageIndex;
              return (
                <button
                  key={stage.key}
                  disabled={isReadOnly}
                  onClick={() => updateBeneficiaryStage(beneficiary.id, stage.key)}
                  className={cn(
                    "group text-right p-3 rounded-xl transition-all border",
                    !isReadOnly && "cursor-pointer",
                    isCurrent
                      ? "bg-[#009ec0] text-white border-[#007f9b] shadow-[0_4px_12px_rgba(0,158,192,0.3)]"
                      : isCompleted
                      ? "bg-[#eef8dc] text-[#2f4706] border-[#c2de8a] hover:bg-[#e4f4c8]"
                      : "bg-white text-[#647b8c] border-[#d3dfe9] hover:border-[#009ec0]/50"
                  )}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={cn(
                        "w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold",
                        isCompleted
                          ? "bg-[#84b328] text-white"
                          : isCurrent
                          ? "bg-white text-[#007a99]"
                          : "bg-[#eaf0f6] text-[#647b8c]"
                      )}
                    >
                      {isCompleted ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                    </span>
                    <span
                      className={cn(
                        "text-[10px] font-bold",
                        isCompleted
                          ? "text-[#4f7011]"
                          : isCurrent
                          ? "text-sky-100"
                          : "text-[#94a3b8]"
                      )}
                    >
                      {isCompleted ? "مكتمل" : isCurrent ? "المرحلة الحالية" : "قادم"}
                    </span>
                  </div>
                  <div
                    className={cn(
                      "text-xs font-bold truncate",
                      isCurrent
                        ? "text-white"
                        : isCompleted
                        ? "text-[#0f2532]"
                        : "text-[#3b5263]"
                    )}
                  >
                    {stage.shortLabel}
                  </div>
                </button>
              );
            })}
          </div>

          {guidanceExpanded && (
            <div className="rounded-xl bg-[#f8fafc] p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <div className="font-bold text-[#0f172a]">
                  متطلبات اكتمال المرحلة:
                </div>
                <div className="space-y-1.5">
                  {readinessChecks.map((chk, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-[#475569]">
                      {chk.done ? (
                        <CheckCircle2 className="w-4 h-4 text-[#88b82e] shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#cbd5e1] shrink-0" />
                      )}
                      <span className={cn(chk.done && "text-[#0f172a] font-medium")}>
                        {chk.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="text-[#64748b] leading-relaxed">
                <div className="font-bold text-[#0f172a] mb-1">
                  توجيه السياسة المهنية
                </div>
                {STAGE_META[currentStageIndex]?.requiredHint}. يُرجى توثيق أي
                ملاحظة طارئة عبر زر الصون فوراً.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* AIRY 8/4 SPLIT WORKSPACE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* MAIN 6-TAB PANEL (8 COLS) */}
        <div className="xl:col-span-8 surface-panel overflow-hidden">
          {/* Crisp Tinted Tab Strip */}
          <div className="px-2 bg-[#f2f6fa] border-b border-[#d3dfe9] flex items-center justify-between gap-0 overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative py-3.5 px-2 text-[11.5px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer",
                    active
                      ? "text-[#006e88] bg-white border-x border-[#d3dfe9] -mb-[1px]"
                      : "text-[#3b5263] hover:text-[#0f2532]"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={cn(
                        "text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums",
                        active
                          ? "bg-[#ecfafd] text-[#007a99]"
                          : "bg-[#f1f5f9] text-[#64748b]"
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                  {active && (
                    <span className="absolute bottom-0 inset-x-2 h-[2.5px] rounded-t-full bg-[#00a8cc]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="p-6">
            {/* TAB 1: PROFILE & HOUSEHOLD */}
            {activeTab === "profile" && (
              <div className="space-y-8">
                <div>
                  <h3 className="text-sm font-bold text-[#0f172a] mb-4">
                    البيانات الأساسية والسكن
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                    <div className="pb-3 border-b border-[#f1f5f9] flex justify-between">
                      <span className="text-[#94a3b8] text-xs">الاسم الكامل</span>
                      <span className="font-semibold text-[#0f172a]">
                        {beneficiary.fullName}
                      </span>
                    </div>
                    <div className="pb-3 border-b border-[#f1f5f9] flex justify-between">
                      <span className="text-[#94a3b8] text-xs">الرقم الوطني</span>
                      <span className="font-semibold text-[#0f172a] tabular-nums">
                        {beneficiary.nationalId || "غير مقيد"}
                      </span>
                    </div>
                    <div className="pb-3 border-b border-[#f1f5f9] flex justify-between">
                      <span className="text-[#94a3b8] text-xs">تاريخ الميلاد</span>
                      <span className="font-semibold text-[#0f172a] tabular-nums">
                        {beneficiary.dateOfBirth}
                      </span>
                    </div>
                    <div className="pb-3 border-b border-[#f1f5f9] flex justify-between">
                      <span className="text-[#94a3b8] text-xs">أخصائي الحالة</span>
                      <span className="font-semibold text-[#0f172a]">
                        {beneficiary.assignedToName}
                      </span>
                    </div>
                    <div className="sm:col-span-2 pb-3 border-b border-[#f1f5f9] flex flex-wrap justify-between gap-2">
                      <span className="text-[#94a3b8] text-xs">العنوان التفصيلي</span>
                      <span className="font-medium text-[#334155]">
                        {beneficiary.location.governorate}، {beneficiary.location.area} —{" "}
                        {beneficiary.location.addressDetails}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-[#0f172a] flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#88b82e]" />
                      <span>أفراد الأسرة ومقدمو الرعاية</span>
                    </h3>
                    <span className="text-xs text-[#94a3b8]">
                      {beneficiary.householdMembers.length} أفراد
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {beneficiary.householdMembers.map((m, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-xl bg-[#f8fafc] flex items-center justify-between"
                      >
                        <div>
                          <div className="text-sm font-semibold text-[#0f172a]">
                            {m.name}
                          </div>
                          <div className="text-xs text-[#64748b] mt-0.5">
                            {m.relationship}
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#475569] bg-white px-2.5 py-1 rounded-lg">
                          {m.age} سنة
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: ASSESSMENT */}
            {activeTab === "assessment" && (
              <div className="space-y-6">
                <div className="space-y-4">
                  {beneficiary.assessments.length === 0 ? (
                    <div className="py-10 text-center text-sm text-[#94a3b8]">
                      لا يوجد تقييم أولي مسجل بعد.
                    </div>
                  ) : (
                    beneficiary.assessments.map((asm) => (
                      <div
                        key={asm.id}
                        className="rounded-2xl bg-[#f8fafc] p-5 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[#64748b] tabular-nums">
                            {asm.assessmentDate} • {asm.createdBy}
                          </span>
                          <RiskBadge level={asm.calculatedRiskLevel} compact />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {asm.riskFactors.map((rf, i) => (
                            <span
                              key={i}
                              className="text-xs font-medium px-3 py-1 rounded-full bg-white text-[#b84a0b]"
                            >
                              {rf}
                            </span>
                          ))}
                        </div>
                        <p className="text-sm text-[#334155] leading-relaxed">
                          {asm.notes}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                {!isReadOnly && (
                  <form
                    onSubmit={handleSaveAssessment}
                    className="pt-6 border-t border-[#f1f5f9] space-y-4"
                  >
                    <h4 className="text-sm font-bold text-[#0f172a]">
                      إضافة تقييم مخاطر جديد
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {RISK_FACTOR_OPTIONS.map((factor) => {
                        const checked = selectedFactors.includes(factor);
                        return (
                          <label
                            key={factor}
                            className={cn(
                              "flex items-center gap-2.5 text-xs p-3 rounded-xl cursor-pointer transition-colors",
                              checked
                                ? "bg-[#fef4ec] text-[#b84a0b] font-semibold"
                                : "bg-[#f8fafc] text-[#475569] hover:bg-[#f1f5f9]"
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setSelectedFactors((prev) =>
                                  checked
                                    ? prev.filter((f) => f !== factor)
                                    : [...prev, factor]
                                )
                              }
                              className="accent-[#e86f25]"
                            />
                            <span>{factor}</span>
                          </label>
                        );
                      })}
                    </div>
                    <textarea
                      rows={2}
                      value={assessmentNotes}
                      onChange={(e) => setAssessmentNotes(e.target.value)}
                      placeholder="ملاحظات الأخصائي وتوصيات التدخل..."
                      className="w-full rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3 text-sm focus:bg-white focus:outline-none focus:border-[#00a8cc]"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="h-9 px-5 rounded-xl bg-[#00a8cc] hover:bg-[#008fae] text-white text-xs font-semibold cursor-pointer"
                      >
                        حفظ التقييم
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* TAB 3: CARE PLAN */}
            {activeTab === "care_plan" && (
              <div className="space-y-6">
                <div className="space-y-3">
                  {beneficiary.carePlans.map((plan) => (
                    <div
                      key={plan.id}
                      className="p-4 rounded-2xl bg-[#f8fafc] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#ecfafd] text-[#007a99]">
                            {plan.domain}
                          </span>
                          <span className="text-xs text-[#94a3b8] tabular-nums">
                            الموعد: {plan.targetDate}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-[#0f172a]">
                          {plan.goal}
                        </div>
                        <div className="text-xs text-[#64748b]">
                          {plan.actions}
                        </div>
                      </div>
                      <button
                        disabled={isReadOnly}
                        onClick={() => toggleCarePlanStatus(beneficiary.id, plan.id)}
                        className={cn(
                          "px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors",
                          !isReadOnly && "cursor-pointer",
                          plan.status === "completed"
                            ? "bg-[#f4fae8] text-[#547514]"
                            : plan.status === "in_progress"
                            ? "bg-[#ecfafd] text-[#007a99]"
                            : "bg-white text-[#64748b]"
                        )}
                      >
                        {plan.status === "completed"
                          ? "مكتمل ✓"
                          : plan.status === "in_progress"
                          ? "قيد التنفيذ"
                          : "مجدول"}
                      </button>
                    </div>
                  ))}
                  {beneficiary.carePlans.length === 0 && (
                    <div className="py-10 text-center text-sm text-[#94a3b8]">
                      لم تُدرج أهداف في خطة الرعاية بعد.
                    </div>
                  )}
                </div>

                {!isReadOnly && (
                  <form
                    onSubmit={handleSaveCarePlan}
                    className="pt-5 border-t border-[#f1f5f9] space-y-3"
                  >
                    <h4 className="text-sm font-bold text-[#0f172a]">
                      إضافة هدف تدخل جديد
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <select
                        value={planDomain}
                        onChange={(e) =>
                          setPlanDomain(e.target.value as CarePlanItem["domain"])
                        }
                        className="h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3 text-xs font-semibold"
                      >
                        <option value="نفسي">نفسي</option>
                        <option value="تعليمي">تعليمي</option>
                        <option value="صحي">صحي</option>
                        <option value="قانوني">قانوني</option>
                      </select>
                      <input
                        required
                        value={planGoal}
                        onChange={(e) => setPlanGoal(e.target.value)}
                        placeholder="الهدف القابل للقياس *"
                        className="sm:col-span-2 h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-sm"
                      />
                      <input
                        type="date"
                        value={planDate}
                        onChange={(e) => setPlanDate(e.target.value)}
                        className="h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3 text-xs"
                      />
                    </div>
                    <div className="flex gap-2.5">
                      <input
                        value={planActions}
                        onChange={(e) => setPlanActions(e.target.value)}
                        placeholder="الإجراءات المطلوبة..."
                        className="flex-1 h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-sm"
                      />
                      <button
                        type="submit"
                        className="h-10 px-5 rounded-xl bg-[#00a8cc] hover:bg-[#008fae] text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        إضافة الهدف
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* TAB 4: SESSIONS */}
            {activeTab === "sessions" && (
              <div className="space-y-6">
                {!isReadOnly && (
                  <form
                    onSubmit={handleSaveSession}
                    className="rounded-2xl bg-[#f8fafc] p-4 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <select
                        value={sessionType}
                        onChange={(e) =>
                          setSessionType(
                            e.target.value as FollowUpSession["sessionType"]
                          )
                        }
                        className="h-9 rounded-xl bg-white border border-[#e2e8f0] px-3 text-xs font-semibold"
                      >
                        <option value="home_visit">زيارة منزلية</option>
                        <option value="office">جلسة مكتبية</option>
                        <option value="phone">متابعة هاتفية</option>
                        <option value="online">عن بُعد</option>
                      </select>
                      <input
                        type="date"
                        value={sessionDate}
                        onChange={(e) => setSessionDate(e.target.value)}
                        className="h-9 rounded-xl bg-white border border-[#e2e8f0] px-3 text-xs"
                      />
                      <input
                        value={sessionNextSteps}
                        onChange={(e) => setSessionNextSteps(e.target.value)}
                        placeholder="الخطوة القادمة..."
                        className="h-9 rounded-xl bg-white border border-[#e2e8f0] px-3 text-xs"
                      />
                    </div>
                    <div className="flex gap-2.5">
                      <input
                        required
                        value={sessionSummary}
                        onChange={(e) => setSessionSummary(e.target.value)}
                        placeholder="ملخص الجلسة والملاحظات *"
                        className="flex-1 h-9 rounded-xl bg-white border border-[#e2e8f0] px-3 text-sm"
                      />
                      <button
                        type="submit"
                        className="h-9 px-5 rounded-xl bg-[#00a8cc] hover:bg-[#008fae] text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        حفظ
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-3">
                  {beneficiary.sessions.map((ses) => {
                    const typeMeta = {
                      home_visit: { label: "زيارة منزلية", icon: Home },
                      office: { label: "مقابلة مكتبية", icon: User },
                      phone: { label: "اتصال هاتفي", icon: Phone },
                      online: { label: "عن بُعد", icon: Video },
                    }[ses.sessionType];
                    const Icon = typeMeta.icon;
                    return (
                      <div
                        key={ses.id}
                        className="p-4 rounded-2xl bg-[#f8fafc] space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#007a99] bg-[#ecfafd] px-2.5 py-1 rounded-full">
                            <Icon className="w-3.5 h-3.5" />
                            {typeMeta.label}
                          </span>
                          <span className="text-[#94a3b8] tabular-nums">
                            {ses.sessionDate} • {ses.createdBy}
                          </span>
                        </div>
                        <p className="text-sm text-[#0f172a] leading-relaxed">
                          {ses.summary}
                        </p>
                        <div className="text-xs text-[#547514] font-medium">
                          الخطوة القادمة: {ses.nextSteps}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 5: REFERRALS */}
            {activeTab === "referrals" && (
              <div className="space-y-5">
                <div className="space-y-3">
                  {beneficiary.referrals.map((ref) => (
                    <div
                      key={ref.id}
                      className="p-4 rounded-2xl bg-[#f8fafc] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-bold text-[#0f172a]">
                          {ref.targetOrganization}
                        </div>
                        <div className="text-xs text-[#007a99] mt-0.5">
                          {ref.serviceType} • {ref.referralDate}
                        </div>
                        <div className="text-xs text-[#64748b] mt-1">
                          {ref.notes}
                        </div>
                      </div>
                      <span
                        className={cn(
                          "px-3 py-1 rounded-full text-xs font-semibold shrink-0 w-fit",
                          ref.status === "completed"
                            ? "bg-[#f4fae8] text-[#547514]"
                            : "bg-[#ecfafd] text-[#007a99]"
                        )}
                      >
                        {ref.status === "completed"
                          ? "مكتملة"
                          : ref.status === "accepted"
                          ? "مقبولة"
                          : "مُرسلة"}
                      </span>
                    </div>
                  ))}
                  {beneficiary.referrals.length === 0 && (
                    <div className="py-10 text-center text-sm text-[#94a3b8]">
                      لا توجد إحالات مسجلة.
                    </div>
                  )}
                </div>

                {!isReadOnly && (
                  <form
                    onSubmit={handleSaveReferral}
                    className="pt-4 border-t border-[#f1f5f9] grid grid-cols-1 sm:grid-cols-4 gap-2.5"
                  >
                    <input
                      required
                      value={refOrg}
                      onChange={(e) => setRefOrg(e.target.value)}
                      placeholder="الجهة الشريكة *"
                      className="h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3 text-xs"
                    />
                    <input
                      required
                      value={refService}
                      onChange={(e) => setRefService(e.target.value)}
                      placeholder="نوع الخدمة *"
                      className="h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3 text-xs"
                    />
                    <input
                      value={refNotes}
                      onChange={(e) => setRefNotes(e.target.value)}
                      placeholder="ملاحظات..."
                      className="h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3 text-xs"
                    />
                    <button
                      type="submit"
                      className="h-10 rounded-xl bg-[#00a8cc] hover:bg-[#008fae] text-white text-xs font-semibold cursor-pointer"
                    >
                      إضافة إحالة
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* TAB 6: ATTACHMENTS */}
            {activeTab === "attachments" && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {beneficiary.attachments.map((att) => (
                    <div
                      key={att.id}
                      className="p-4 rounded-2xl bg-[#f8fafc] flex items-center gap-3"
                    >
                      <div className="w-10 h-10 rounded-xl bg-white text-[#007a99] flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#0f172a] truncate">
                          {att.fileName}
                        </div>
                        <div className="text-[11px] text-[#64748b] mt-0.5">
                          {att.category} • {att.fileSize}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {!isReadOnly && (
                  <div className="pt-4 border-t border-[#f1f5f9] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f2f6fa] border border-dashed border-[#009ec0]/50 p-3.5">
                      <div className="text-xs text-[#3b5263]">
                        <strong>رفع ملف فعلي (PDF أو صورة):</strong> تُضغط الصور
                        تلقائياً لتوفير البيانات في العمل الميداني.
                      </div>
                      <label className="h-9 px-4 rounded-xl bg-[#009ec0] hover:bg-[#00829e] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>اختيار ملف من الجهاز</span>
                        <input
                          type="file"
                          accept="application/pdf,image/*"
                          onChange={handleRealFileUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <form
                      onSubmit={handleSaveAttachment}
                      className="flex flex-col sm:flex-row gap-2.5"
                    >
                      <input
                        required
                        value={attName}
                        onChange={(e) => setAttName(e.target.value)}
                        placeholder="أو أضف مرجع وثيقة بالاسم *"
                        className="flex-1 h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-xs"
                      />
                      <select
                        value={attCategory}
                        onChange={(e) =>
                          setAttCategory(e.target.value as typeof attCategory)
                        }
                        className="h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3 text-xs font-semibold"
                      >
                        <option value="موافقة ولي أمر">موافقة ولي أمر</option>
                        <option value="هوية ووثائق">هوية ووثائق</option>
                        <option value="تقرير طبي">تقرير طبي</option>
                        <option value="تقرير مدرسي">تقرير مدرسي</option>
                      </select>
                      <button
                        type="submit"
                        className="h-10 px-5 rounded-xl bg-[#0e3140] hover:bg-[#154255] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <span>حفظ</span>
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* AIRY SIDE RAIL (4 COLS) */}
        <div className="xl:col-span-4 space-y-5">
          {/* Completeness Ring */}
          <div className="surface-panel p-5 flex items-center gap-4">
            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r={circleRadius}
                  fill="none"
                  stroke="#eef2f6"
                  strokeWidth="5"
                />
                <circle
                  cx="28"
                  cy="28"
                  r={circleRadius}
                  fill="none"
                  stroke={readinessPct >= 80 ? "#88b82e" : "#00a8cc"}
                  strokeWidth="5"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute text-xs font-bold text-[#0f172a] tabular-nums">
                {readinessPct}%
              </span>
            </div>
            <div>
              <div className="text-sm font-bold text-[#0f172a]">
                اكتمال توثيق الملف
              </div>
              <p className="text-xs text-[#64748b] mt-0.5 leading-relaxed">
                مستوفى {completedChecksCount} من {readinessChecks.length} معايير
                أساسية.
              </p>
            </div>
          </div>

          {/* Clean Activity Feed */}
          <div className="surface-panel p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[#0f172a] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#00a8cc]" />
                <span>النشاطات الأخيرة</span>
              </h3>
              <span className="text-xs text-[#94a3b8] tabular-nums">
                {unifiedTimeline.length}
              </span>
            </div>

            <div className="relative border-r border-[#eef2f6] pr-4 space-y-4">
              {unifiedTimeline.slice(0, 6).map((item) => (
                <div key={item.id} className="relative">
                  <span
                    className={cn(
                      "absolute -right-[21px] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white",
                      item.tone === "cyan"
                        ? "bg-[#00a8cc]"
                        : item.tone === "orange"
                        ? "bg-[#e86f25]"
                        : item.tone === "lime"
                        ? "bg-[#88b82e]"
                        : "bg-[#94a3b8]"
                    )}
                  />
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0f172a]">
                      {item.typeLabel}
                    </span>
                    <span dir="ltr" className="text-[11px] text-[#94a3b8] tabular-nums">
                      {item.date}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748b] mt-1 line-clamp-2 leading-relaxed">
                    {item.title}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
