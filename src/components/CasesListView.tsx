"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpLeft,
  ChevronLeft,
  Kanban,
  LayoutList,
  Plus,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { STAGE_META } from "@/data/mock-data";
import { CaseStage, RiskLevel } from "@/types";
import { cn } from "@/lib/utils";

export function RiskBadge({
  level,
  compact = false,
}: {
  level: RiskLevel;
  compact?: boolean;
}) {
  const styles: Record<
    RiskLevel,
    { label: string; short: string; cls: string; dot: string }
  > = {
    high: {
      label: "خطورة مرتفعة",
      short: "مرتفع",
      cls: "bg-[#fef4ec] text-[#b84a0b]",
      dot: "bg-[#e86f25]",
    },
    medium: {
      label: "خطورة متوسطة",
      short: "متوسط",
      cls: "bg-amber-50 text-amber-800",
      dot: "bg-amber-500",
    },
    low: {
      label: "مستقر",
      short: "منخفض",
      cls: "bg-[#f4fae8] text-[#547514]",
      dot: "bg-[#88b82e]",
    },
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap",
        compact ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs",
        styles[level].cls
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", styles[level].dot)} />
      <span>{compact ? styles[level].short : styles[level].label}</span>
    </span>
  );
}

export function InlineStageMeter({ stage }: { stage: CaseStage }) {
  const idx = STAGE_META.findIndex((s) => s.key === stage);
  const meta = STAGE_META[idx];
  return (
    <div className="inline-flex flex-col gap-1.5 min-w-[120px]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[#0f172a]">
          {meta?.shortLabel}
        </span>
        <span className="text-[11px] text-[#94a3b8] tabular-nums">
          {idx + 1}/5
        </span>
      </div>
      <div className="flex items-center gap-1">
        {STAGE_META.map((s, i) => (
          <span
            key={s.key}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors",
              i < idx
                ? "bg-[#88b82e]"
                : i === idx
                ? stage === "closed"
                  ? "bg-[#88b82e]"
                  : "bg-[#00a8cc]"
                : "bg-[#e9eef4]"
            )}
          />
        ))}
      </div>
    </div>
  );
}

export function CasesListView() {
  const {
    currentUser,
    beneficiaries,
    visibleBeneficiaries,
    dropdownConfig,
    openBeneficiary,
    addBeneficiary,
    updateBeneficiaryStage,
    reassignBeneficiary,
    openQuickReport,
  } = useApp();

  const [viewMode, setViewMode] = useState<"table" | "kanban">("table");
  const [savedView, setSavedView] = useState<"all" | "urgent" | "needs_plan">(
    "all"
  );
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState<CaseStage | "all">("all");
  const [govFilter, setGovFilter] = useState<string>("all");
  const [newCaseOpen, setNewCaseOpen] = useState(false);

  // New Case Intake State
  const [fullName, setFullName] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("2017-05-10");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [governorate, setGovernorate] = useState("دمشق");
  const [area, setArea] = useState("");
  const [addressDetails, setAddressDetails] = useState("");
  const [caregiverName, setCaregiverName] = useState("");
  const [caregiverRelation, setCaregiverRelation] = useState("الأم");
  const [caregiverPhone, setCaregiverPhone] = useState("");
  const [riskLevel, setRiskLevel] = useState<RiskLevel>("medium");

  const filtered = useMemo(() => {
    return visibleBeneficiaries.filter((b) => {
      if (savedView === "urgent" && b.riskLevel !== "high") return false;
      if (
        savedView === "needs_plan" &&
        (b.carePlans.length > 0 || b.stage === "closed")
      )
        return false;

      const matchesQuery =
        !query.trim() ||
        b.fullName.includes(query.trim()) ||
        b.caseCode.toLowerCase().includes(query.trim().toLowerCase()) ||
        (b.nationalId && b.nationalId.includes(query.trim())) ||
        b.caregiver.name.includes(query.trim());
      const matchesStage = stageFilter === "all" || b.stage === stageFilter;
      const matchesGov =
        govFilter === "all" || b.location.governorate === govFilter;
      return matchesQuery && matchesStage && matchesGov;
    });
  }, [visibleBeneficiaries, savedView, query, stageFilter, govFilter]);

  const duplicateMatches = useMemo(() => {
    const cleanName = fullName.trim();
    const cleanId = nationalId.trim();
    if (cleanName.length < 3 && cleanId.length < 4) return [];
    return beneficiaries.filter((b) => {
      const nameHit = cleanName.length >= 3 && b.fullName.includes(cleanName);
      const idHit = cleanId.length >= 4 && b.nationalId === cleanId;
      return nameHit || idHit;
    });
  }, [beneficiaries, fullName, nationalId]);

  const canCreateCase =
    currentUser.role === "case_worker" || currentUser.role === "case_supervisor";
  const isReadOnly = currentUser.role === "safeguarding_lead";

  const handleCreateCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !caregiverName.trim()) return;
    const birthYear = parseInt(dateOfBirth.split("-")[0] || "2017", 10);
    const age = Math.max(1, 2026 - birthYear);

    const created = addBeneficiary({
      fullName: fullName.trim(),
      nationalId: nationalId.trim() || undefined,
      dateOfBirth,
      age,
      gender,
      location: {
        governorate,
        area: area.trim() || "وسط المدينة",
        addressDetails: addressDetails.trim() || "غير محدد",
      },
      caregiver: {
        name: caregiverName.trim(),
        relationship: caregiverRelation,
        phone: caregiverPhone.trim() || "093-000-0000",
      },
      householdMembers: [
        { name: caregiverName.trim(), relationship: caregiverRelation, age: 35 },
      ],
      stage: "intake",
      riskLevel,
      assignedTo: currentUser.role === "case_worker" ? currentUser.uid : "usr-cw-1",
      assignedToName:
        currentUser.role === "case_worker" ? currentUser.fullName : "سارة الأحمد",
      supervisorId: "usr-sup-1",
      supervisorName: "د. طارق المنصور",
    });

    setNewCaseOpen(false);
    setFullName("");
    setNationalId("");
    setArea("");
    setAddressDetails("");
    setCaregiverName("");
    setCaregiverPhone("");
    openBeneficiary(created.id);
  };

  const totalCount = visibleBeneficiaries.length;
  const activeCount = visibleBeneficiaries.filter((b) => b.stage !== "closed").length;
  const highRiskCount = visibleBeneficiaries.filter(
    (b) => b.riskLevel === "high" && b.stage !== "closed"
  ).length;
  const withCarePlanCount = visibleBeneficiaries.filter(
    (b) => b.carePlans.length > 0
  ).length;
  const planCoveragePct = Math.round(
    (withCarePlanCount / Math.max(1, totalCount)) * 100
  );
  const closedCount = visibleBeneficiaries.filter((b) => b.stage === "closed").length;

  return (
    <div className="space-y-6">
      {/* EDITORIAL PAGE HEADER (ZERO BOX CLUTTER) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0f172a] tracking-tight">
            ملفات الأطفال والمستفيدين
          </h2>
          <p className="text-sm text-[#64748b] mt-1">
            {currentUser.role === "case_worker"
              ? "تعرض هذه القائمة الحالات المسندة إليك حصرياً وفق سياسة العزل."
              : "إشراف موحّد على مسار الحالات وخطط الرعاية عبر الفريق."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Sleek View Switcher */}
          <div className="inline-flex rounded-xl bg-[#eef2f6] p-1">
            <button
              onClick={() => setViewMode("table")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer",
                viewMode === "table"
                  ? "bg-white text-[#0f172a] shadow-xs"
                  : "text-[#64748b] hover:text-[#0f172a]"
              )}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>جدول</span>
            </button>
            <button
              onClick={() => setViewMode("kanban")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer",
                viewMode === "kanban"
                  ? "bg-white text-[#0f172a] shadow-xs"
                  : "text-[#64748b] hover:text-[#0f172a]"
              )}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>مسار المراحل</span>
            </button>
          </div>

          {canCreateCase && (
            <button
              onClick={() => setNewCaseOpen(true)}
              className="h-9 px-4 rounded-xl bg-[#00a8cc] hover:bg-[#008fae] text-white text-xs font-semibold shadow-[0_4px_14px_-3px_rgba(0,168,204,0.45)] flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل حالة جديدة</span>
            </button>
          )}
        </div>
      </div>

      {/* DSL Read-Only Notice */}
      {isReadOnly && (
        <div className="rounded-xl bg-[#fef4ec] px-4 py-3 text-xs text-[#b84a0b] flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[#e86f25] shrink-0" />
          <span>
            أنت تستعرض ملفات الأطفال بوضع <strong>القراءة التحقيقية فقط</strong>{" "}
            لأغراض متابعة بلاغات الصون المرتبطة.
          </span>
        </div>
      )}

      {/* HIGH-CONTRAST 4-COLUMN BRAND-ACCENTED METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-panel p-5 border-t-[3px] border-t-[#009ec0]">
          <div className="text-xs font-semibold text-[#647b8c]">الحالات النشطة</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-[#0f2532] tabular-nums">
              {activeCount}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#e4f7fc] text-[#006e88]">
              من {totalCount} ملف
            </span>
          </div>
        </div>

        <div className="surface-panel p-5 border-t-[3px] border-t-[#e86f25]">
          <div className="text-xs font-semibold text-[#647b8c]">أولوية قصوى / خطورة</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-[#e86f25] tabular-nums">
              {highRiskCount}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#fdeee3] text-[#b44808]">
              متابعة عاجلة
            </span>
          </div>
        </div>

        <div className="surface-panel p-5 border-t-[3px] border-t-[#0e3140]">
          <div className="text-xs font-semibold text-[#647b8c]">تغطية خطط الرعاية</div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-3xl font-extrabold text-[#0f2532] tabular-nums">
              {planCoveragePct}%
            </span>
            <div className="flex-1 max-w-[96px] h-2 rounded-full bg-[#e4ecf3] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#009ec0]"
                style={{ width: `${planCoveragePct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="surface-panel p-5 border-t-[3px] border-t-[#84b328]">
          <div className="text-xs font-semibold text-[#647b8c]">حالات مغلقة بنجاح</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-extrabold text-[#4f7011] tabular-nums">
              {closedCount}
            </span>
            <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-[#eef8dc] text-[#4f7011]">
              مكتملة الأهداف
            </span>
          </div>
        </div>
      </div>

      {/* MAIN WORKSPACE SURFACE */}
      <div className="surface-panel overflow-hidden">
        {/* Crisp Tinted Filter Bar */}
        <div className="px-5 py-3.5 bg-[#f2f6fa] border-b border-[#d3dfe9] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: "all", label: "الكل" },
                { id: "urgent", label: "خطورة مرتفعة" },
                { id: "needs_plan", label: "بانتظار خطة رعاية" },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                onClick={() => setSavedView(preset.id)}
                className={cn(
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer border",
                  savedView === preset.id
                    ? "bg-[#0e3140] text-white border-[#0e3140] shadow-xs"
                    : "bg-white text-[#3b5263] border-[#cbd7e3] hover:border-[#009ec0] hover:text-[#0f2532]"
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#647b8c] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="بحث بالاسم أو رمز الحالة..."
                className="w-full h-9 pr-9 pl-3 rounded-lg bg-white border border-[#cbd7e3] focus:border-[#009ec0] text-xs text-[#0f2532] focus:outline-none transition-all"
              />
            </div>

            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as CaseStage | "all")}
              className="h-9 rounded-lg bg-white border border-[#cbd7e3] px-3 text-xs font-semibold text-[#3b5263] focus:outline-none focus:border-[#009ec0] cursor-pointer"
            >
              <option value="all">جميع المراحل</option>
              {STAGE_META.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.shortLabel}
                </option>
              ))}
            </select>

            <select
              value={govFilter}
              onChange={(e) => setGovFilter(e.target.value)}
              className="h-9 rounded-lg bg-white border border-[#cbd7e3] px-3 text-xs font-semibold text-[#3b5263] focus:outline-none focus:border-[#009ec0] cursor-pointer"
            >
              <option value="all">كل المحافظات</option>
              {dropdownConfig.governorates.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* TABLE VIEW (CRISP CONTRAST & READABILITY) */}
        {viewMode === "table" ? (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-[#f6f9fc] border-b border-[#d3dfe9] text-xs font-bold text-[#3b5263]">
                  <th className="py-3.5 px-5">المستفيد</th>
                  <th className="py-3.5 px-4">مقدم الرعاية والموقع</th>
                  <th className="py-3.5 px-4">المرحلة</th>
                  <th className="py-3.5 px-4">الخطورة</th>
                  <th className="py-3.5 px-4">الأخصائي</th>
                  <th className="py-3.5 px-4">آخر تحديث</th>
                  <th className="py-3.5 px-5 text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9] text-sm">
                {filtered.map((ben) => (
                  <tr
                    key={ben.id}
                    onClick={() => openBeneficiary(ben.id)}
                    className="hover:bg-[#f8fafc] transition-colors cursor-pointer group"
                  >
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-[#ecfafd] text-[#007a99] font-bold text-xs flex items-center justify-center shrink-0">
                          {ben.fullName.charAt(0)}
                        </div>
                        <div>
                          <div className="font-semibold text-[#0f172a] group-hover:text-[#007a99] transition-colors">
                            {ben.fullName}
                          </div>
                          <div className="text-xs text-[#94a3b8] flex items-center gap-2 mt-0.5 tabular-nums">
                            <span dir="ltr">{ben.caseCode}</span>
                            <span>•</span>
                            <span>
                              {ben.gender === "male" ? "ذكر" : "أنثى"}، {ben.age}{" "}
                              سنوات
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="text-[13px] font-medium text-[#334155]">
                        {ben.caregiver.name}
                        <span className="text-[#94a3b8] text-xs mr-1">
                          ({ben.caregiver.relationship})
                        </span>
                      </div>
                      <div className="text-xs text-[#94a3b8] mt-0.5">
                        {ben.location.governorate} — {ben.location.area}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <InlineStageMeter stage={ben.stage} />
                    </td>
                    <td className="py-4 px-4">
                      <RiskBadge level={ben.riskLevel} compact />
                    </td>
                    <td
                      className="py-4 px-4 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {currentUser.role === "case_supervisor" ? (
                        <select
                          value={ben.assignedTo}
                          onChange={(e) => {
                            const name =
                              e.target.value === "usr-cw-1"
                                ? "سارة الأحمد"
                                : "أحمد الشريف";
                            reassignBeneficiary(ben.id, e.target.value, name);
                          }}
                          className="h-8 text-xs font-semibold rounded-lg bg-[#f8fafc] border border-[#e2e8f0] px-2.5 focus:outline-none focus:border-[#00a8cc]"
                        >
                          <option value="usr-cw-1">سارة الأحمد</option>
                          <option value="usr-cw-2">أحمد الشريف</option>
                        </select>
                      ) : (
                        <span className="text-xs font-medium text-[#475569]">
                          {ben.assignedToName}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <span dir="ltr" className="text-xs text-[#94a3b8] tabular-nums">
                        {ben.updatedAt}
                      </span>
                    </td>
                    <td
                      className="py-4 px-5 whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openBeneficiary(ben.id)}
                          className="h-8 px-3 rounded-lg bg-[#f1f5f9] group-hover:bg-[#00a8cc] text-[#334155] group-hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition-all cursor-pointer"
                        >
                          <span>فتح</span>
                          <ArrowUpLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openQuickReport(ben.id)}
                          title="إبلاغ صون مرتبط بالطفل"
                          className="h-8 w-8 rounded-lg text-[#e86f25] hover:bg-[#fef4ec] flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <ShieldAlert className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-14 text-center text-sm text-[#94a3b8]"
                    >
                      لا توجد حالات مطابقة للبحث الحالي.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* KANBAN PIPELINE VIEW */
          <div className="p-5 bg-[#f8fafc]/60">
            <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
              {STAGE_META.map((stage, sIdx) => {
                const stageCases = filtered.filter((b) => b.stage === stage.key);
                const nextStage = STAGE_META[sIdx + 1];
                return (
                  <div
                    key={stage.key}
                    className="rounded-2xl bg-[#f1f5f9]/70 p-3 flex flex-col min-h-[420px]"
                  >
                    <div className="px-1.5 pb-3 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0f172a]">
                        {stage.shortLabel}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white text-[#64748b] tabular-nums">
                        {stageCases.length}
                      </span>
                    </div>

                    <div className="space-y-2.5 flex-1">
                      {stageCases.map((ben) => (
                        <div
                          key={ben.id}
                          className="bg-white rounded-xl p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md transition-all space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              dir="ltr"
                              className="text-[11px] font-semibold text-[#007a99] tabular-nums"
                            >
                              {ben.caseCode}
                            </span>
                            <RiskBadge level={ben.riskLevel} compact />
                          </div>

                          <button
                            onClick={() => openBeneficiary(ben.id)}
                            className="text-right block w-full font-bold text-[13px] text-[#0f172a] hover:text-[#007a99] cursor-pointer"
                          >
                            {ben.fullName}
                          </button>

                          <div className="text-xs text-[#64748b]">
                            {ben.location.governorate} • {ben.age} سنوات
                          </div>

                          <div className="pt-2.5 border-t border-[#f1f5f9] flex items-center justify-between">
                            <button
                              onClick={() => openBeneficiary(ben.id)}
                              className="text-xs font-semibold text-[#007a99] hover:underline cursor-pointer"
                            >
                              الملف
                            </button>
                            {!isReadOnly && nextStage && (
                              <button
                                onClick={() =>
                                  updateBeneficiaryStage(ben.id, nextStage.key)
                                }
                                className="inline-flex items-center gap-0.5 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#f4fae8] hover:bg-[#88b82e] text-[#547514] hover:text-white transition-colors cursor-pointer"
                              >
                                <span>ترقية</span>
                                <ChevronLeft className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}

                      {stageCases.length === 0 && (
                        <div className="py-10 text-center text-xs text-[#94a3b8]">
                          لا توجد حالات
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* NEW CASE INTAKE MODAL */}
      {newCaseOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[3px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-[#eef2f6] flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#0f172a]">
                  تسجيل حالة طفل جديدة
                </h2>
                <p className="text-xs text-[#64748b] mt-0.5">
                  يُفحص التكرار تلقائياً عند كتابة الاسم أو الرقم الوطني.
                </p>
              </div>
              <button
                onClick={() => setNewCaseOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#f1f5f9] text-[#64748b] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCase} className="p-6 space-y-4">
              {duplicateMatches.length > 0 && (
                <div className="rounded-xl bg-[#fef4ec] p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#b84a0b]">
                    <AlertCircle className="w-4 h-4 text-[#e86f25] shrink-0" />
                    <span>تنبيه فحص التكرار: توجد ملفات مطابقة في النظام</span>
                  </div>
                  {duplicateMatches.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between text-xs bg-white rounded-lg px-3 py-2"
                    >
                      <span>
                        <strong>{m.fullName}</strong> ({m.caseCode})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNewCaseOpen(false);
                          openBeneficiary(m.id);
                        }}
                        className="text-[#007a99] font-bold hover:underline cursor-pointer"
                      >
                        فتح الملف
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                    الاسم الكامل للطفل *
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-sm focus:bg-white focus:outline-none focus:border-[#00a8cc]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                    الرقم الوطني
                  </label>
                  <input
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-sm focus:bg-white focus:outline-none focus:border-[#00a8cc]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                    تاريخ الميلاد *
                  </label>
                  <input
                    type="date"
                    required
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-sm focus:bg-white focus:outline-none focus:border-[#00a8cc]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                    الجنس
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as "male" | "female")}
                    className="w-full h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-sm focus:bg-white focus:outline-none focus:border-[#00a8cc]"
                  >
                    <option value="male">ذكر</option>
                    <option value="female">أنثى</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                    المحافظة
                  </label>
                  <select
                    value={governorate}
                    onChange={(e) => setGovernorate(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-sm focus:bg-white focus:outline-none focus:border-[#00a8cc]"
                  >
                    {dropdownConfig.governorates.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                    المنطقة / الحي
                  </label>
                  <input
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-sm focus:bg-white focus:outline-none focus:border-[#00a8cc]"
                  />
                </div>
              </div>

              <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                    مقدم الرعاية *
                  </label>
                  <input
                    required
                    value={caregiverName}
                    onChange={(e) => setCaregiverName(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-sm focus:bg-white focus:outline-none focus:border-[#00a8cc]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                    صلة القرابة
                  </label>
                  <select
                    value={caregiverRelation}
                    onChange={(e) => setCaregiverRelation(e.target.value)}
                    className="w-full h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-sm focus:bg-white focus:outline-none focus:border-[#00a8cc]"
                  >
                    <option value="الأم">الأم</option>
                    <option value="الأب">الأب</option>
                    <option value="الجدة">الجدة</option>
                    <option value="وصي قانوني">وصي قانوني</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                    رقم الهاتف
                  </label>
                  <input
                    value={caregiverPhone}
                    onChange={(e) => setCaregiverPhone(e.target.value)}
                    placeholder="093-xxx-xxxx"
                    className="w-full h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-sm focus:bg-white focus:outline-none focus:border-[#00a8cc]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#475569] mb-1.5">
                  مستوى الخطورة الأولي
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { k: "high", l: "مرتفع" },
                      { k: "medium", l: "متوسط" },
                      { k: "low", l: "منخفض" },
                    ] as const
                  ).map((opt) => (
                    <button
                      type="button"
                      key={opt.k}
                      onClick={() => setRiskLevel(opt.k)}
                      className={cn(
                        "h-10 rounded-xl text-xs font-semibold transition-all cursor-pointer",
                        riskLevel === opt.k
                          ? opt.k === "high"
                            ? "bg-[#fef4ec] text-[#b84a0b] ring-2 ring-[#e86f25]"
                            : opt.k === "medium"
                            ? "bg-amber-50 text-amber-900 ring-2 ring-amber-400"
                            : "bg-[#f4fae8] text-[#547514] ring-2 ring-[#88b82e]"
                          : "bg-[#f8fafc] text-[#64748b] hover:bg-[#f1f5f9]"
                      )}
                    >
                      {opt.l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#eef2f6] flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setNewCaseOpen(false)}
                  className="h-10 px-5 rounded-xl text-xs font-semibold text-[#64748b] hover:bg-[#f1f5f9] cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="h-10 px-6 rounded-xl bg-[#00a8cc] hover:bg-[#008fae] text-white text-xs font-semibold cursor-pointer"
                >
                  حفظ وإنشاء الملف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
