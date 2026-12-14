"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowUpLeft,
  CheckCircle2,
  Code2,
  FileLock2,
  Fingerprint,
  History,
  KeyRound,
  Lock,
  Plus,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ChronologyEntry, IncidentStatus } from "@/types";
import { cn } from "@/lib/utils";

const STATUS_META: Record<IncidentStatus, { label: string; cls: string }> = {
  new: {
    label: "جديد",
    cls: "bg-[#fef2ea] text-[#c85310]",
  },
  under_investigation: {
    label: "قيد التحقيق",
    cls: "bg-[#e6f7fb] text-[#007591]",
  },
  action_taken: {
    label: "إجراء تصحيحي",
    cls: "bg-amber-50 text-amber-800",
  },
  closed: {
    label: "مغلق",
    cls: "bg-[#f0f8e2] text-[#4f7212]",
  },
};

export function SafeguardingDashboardView() {
  const {
    currentUser,
    incidents,
    urgentAlerts,
    acknowledgeAlert,
    updateIncidentStatus,
    addChronologyEntry,
    openBeneficiary,
    openQuickReport,
    auditLogs,
    logAudit,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<IncidentStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string>(incidents[0]?.id || "");
  const [showRawCipher, setShowRawCipher] = useState(false);
  const [subView, setSubView] = useState<"console" | "audit">("console");

  const [actionType, setActionType] =
    useState<ChronologyEntry["actionType"]>("مقابلة");
  const [notes, setNotes] = useState("");

  const activeUrgentAlerts = urgentAlerts.filter((a) => !a.acknowledged);

  if (currentUser.role !== "safeguarding_lead") {
    return (
      <div className="surface-panel p-12 text-center max-w-lg mx-auto mt-12">
        <div className="w-14 h-14 rounded-2xl bg-[#fef2ea] text-[#e86f25] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-[#1a2736]">
          منطقة معزولة أمنياً — وحدة الصون (DSL)
        </h2>
        <p className="mt-2 text-sm text-[#526275] leading-relaxed">
          طبقاً لقواعد الأمان الصارمة، القراءة والتحقيق في بلاغات الصون المشفّرة
          محصورة حصرياً بمسؤول الصون المعتمد.
        </p>
      </div>
    );
  }

  const filteredIncidents = incidents.filter(
    (inc) => statusFilter === "all" || inc.status === statusFilter
  );

  const selectedIncident =
    incidents.find((i) => i.id === selectedId) || filteredIncidents[0];

  const handleSelectIncident = (id: string, code: string) => {
    setSelectedId(id);
    logAudit("VIEW_SAFEGUARDING", code, `فتح وفك تشفير البلاغ ${code}`);
  };

  const handleAddChronology = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident || !notes.trim()) return;
    addChronologyEntry(selectedIncident.id, {
      actionDate: "2026-12-14 20:55",
      actionType,
      decryptedNotes: notes.trim(),
      loggedBy: `${currentUser.fullName} (DSL)`,
    });
    setNotes("");
  };

  const incidentAuditTrail = selectedIncident
    ? auditLogs.filter((l) => l.targetId === selectedIncident.incidentCode)
    : [];

  const newCount = incidents.filter((i) => i.status === "new").length;
  const investigatingCount = incidents.filter(
    (i) => i.status === "under_investigation"
  ).length;
  const urgentCount = incidents.filter(
    (i) => i.isImmediateDanger && i.status !== "closed"
  ).length;
  const resolvedCount = incidents.filter(
    (i) => i.status === "action_taken" || i.status === "closed"
  ).length;

  return (
    <div className="space-y-6">
      {/* TOP HEADER ROW (MATCHES BENTO DASHBOARD RHYTHM) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-[#1a2736] tracking-tight">
              إدارة الصون والتحقيقات
            </h1>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-[#f0f8e2] text-[#4f7212]">
              <KeyRound className="w-3 h-3" />
              AES-256-GCM مفكوك لـ DSL
            </span>
          </div>
          <p className="text-xs font-medium text-[#8a97a8] mt-1">
            وحدة الصون والامتثال المستقلة • سجل تسلسل زمني وتدقيق غير قابل للتعديل
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-full bg-white border border-[#edf0f5] p-1 shadow-2xs">
            <button
              onClick={() => setSubView("console")}
              className={cn(
                "h-8 px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
                subView === "console"
                  ? "bg-[#fef2ea] text-[#c85310]"
                  : "text-[#526275] hover:text-[#1a2736]"
              )}
            >
              <FileLock2 className="w-3.5 h-3.5" />
              <span>البلاغات ({incidents.length})</span>
            </button>
            <button
              onClick={() => setSubView("audit")}
              className={cn(
                "h-8 px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
                subView === "audit"
                  ? "bg-[#e6f7fb] text-[#007591]"
                  : "text-[#526275] hover:text-[#1a2736]"
              )}
            >
              <History className="w-3.5 h-3.5" />
              <span>سجل التدقيق ({auditLogs.length})</span>
            </button>
          </div>

          <button
            onClick={() => openQuickReport(null)}
            className="h-10 px-5 rounded-full bg-[#24384d] hover:bg-[#1a2b3c] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_4px_14px_rgba(36,56,77,0.28)] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>بلاغ صون جديد</span>
          </button>
        </div>
      </div>

      {/* SOFT WARM EMERGENCY ALERT BANNER */}
      {activeUrgentAlerts.length > 0 && (
        <div className="rounded-[20px] bg-gradient-to-l from-[#fde9d9] via-[#fef2ea] to-white border border-[#f5cda9] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#e86f25] text-white flex items-center justify-center shrink-0 shadow-sm">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#9c3f08]">
                تنبيه طوارئ فوري ({activeUrgentAlerts.length}) — يتطلب استجابة عاجلة
              </div>
              <div className="text-xs text-[#526275] mt-0.5">
                البلاغ{" "}
                <strong className="text-[#1a2736]">
                  {activeUrgentAlerts[0].incidentCode}
                </strong>{" "}
                • {activeUrgentAlerts[0].incidentType} —{" "}
                {activeUrgentAlerts[0].location}
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              setSelectedId(activeUrgentAlerts[0].incidentId);
              setSubView("console");
              acknowledgeAlert(activeUrgentAlerts[0].id);
            }}
            className="h-9 px-5 rounded-full bg-[#e86f25] hover:bg-[#d25c14] text-white text-xs font-bold shadow-xs shrink-0 cursor-pointer"
          >
            فتح وتأكيد الاستلام
          </button>
        </div>
      )}

      {/* 4 SOFT BENTO KPI CARDS (IDENTICAL TO HOME DASHBOARD STYLE) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-panel p-5 flex flex-col justify-between min-h-[122px]">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#526275]">
              بلاغات جديدة
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#fef2ea] text-[#e86f25] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-[#1a2736] tabular-nums">
              {newCount}
            </div>
            <div className="text-[11px] text-[#8a97a8] mt-0.5">
              بانتظار المراجعة الأولية
            </div>
          </div>
        </div>

        <div className="surface-panel p-5 flex flex-col justify-between min-h-[122px]">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#526275]">
              قيد التحقيق
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#e6f7fb] text-[#00a5c8] flex items-center justify-center shrink-0">
              <SearchCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-[#1a2736] tabular-nums">
              {investigatingCount}
            </div>
            <div className="text-[11px] text-[#8a97a8] mt-0.5">
              ملفات قيد جمع الإفادات
            </div>
          </div>
        </div>

        <div className="surface-panel p-5 flex flex-col justify-between min-h-[122px]">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#526275]">
              حالات خطر فوري
            </span>
            <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-[#e86f25] tabular-nums">
              {urgentCount}
            </div>
            <div className="text-[11px] text-[#8a97a8] mt-0.5">
              أولوية قصوى للطوارئ
            </div>
          </div>
        </div>

        <div className="surface-panel p-5 flex flex-col justify-between min-h-[122px]">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold text-[#526275]">
              إجراء تصحيحي / مغلق
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#f0f8e2] text-[#88b82e] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-[#4f7212] tabular-nums">
              {resolvedCount}
            </div>
            <div className="text-[11px] text-[#8a97a8] mt-0.5">
              تمت معالجتها وتوثيقها
            </div>
          </div>
        </div>
      </div>

      {subView === "audit" ? (
        <div className="surface-panel overflow-hidden">
          <div className="px-6 py-5 border-b border-[#f1f3f8] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#1a2736]">
                سجل التدقيق والوصول الأمني (Audit Trail)
              </h3>
              <p className="text-xs text-[#8a97a8] mt-0.5">
                يسجل تلقائياً كل عملية فتح أو فك تشفير لبلاغات الصون.
              </p>
            </div>
            <span className="text-xs font-bold text-[#4f7212] bg-[#f0f8e2] px-3.5 py-1.5 rounded-full">
              غير قابل للتعديل أو الحذف
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-[#f1f3f8] text-xs font-semibold text-[#8a97a8]">
                  <th className="py-3.5 px-6">الوقت</th>
                  <th className="py-3.5 px-4">المستخدم</th>
                  <th className="py-3.5 px-4">العملية</th>
                  <th className="py-3.5 px-4">الرمز</th>
                  <th className="py-3.5 px-6">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f4f5f9]">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#f7f8fc]">
                    <td className="py-4 px-6 text-xs text-[#8a97a8] tabular-nums whitespace-nowrap">
                      <span dir="ltr">{log.timestamp}</span>
                    </td>
                    <td className="py-4 px-4 text-xs">
                      <span className="font-bold text-[#1a2736]">
                        {log.actorName}
                      </span>
                      <span className="text-[#8a97a8] mr-1.5">
                        ({log.actorRole})
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-[#f4f5f9] text-[#526275]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-xs font-bold text-[#007591] tabular-nums">
                      <span dir="ltr">{log.targetId}</span>
                    </td>
                    <td className="py-4 px-6 text-xs text-[#526275]">
                      {log.targetLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ASYMMETRIC BENTO SAFEGUARDING WORKSPACE */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* RIGHT BENTO CARD (4 COLS): SOFT INCIDENTS QUEUE */}
          <div className="xl:col-span-4 surface-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#1a2736]">
                صندوق البلاغات المشفّرة
              </h2>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#f4f5f9] text-[#526275] tabular-nums">
                {filteredIncidents.length}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { k: "all", l: "الكل" },
                  { k: "new", l: "جديد" },
                  { k: "under_investigation", l: "قيد التحقيق" },
                  { k: "action_taken", l: "تصحيحي" },
                ] as const
              ).map((f) => (
                <button
                  key={f.k}
                  onClick={() => setStatusFilter(f.k)}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer",
                    statusFilter === f.k
                      ? "bg-[#24384d] text-white"
                      : "bg-[#f4f5f9] text-[#526275] hover:bg-[#eaedf5]"
                  )}
                >
                  {f.l}
                </button>
              ))}
            </div>

            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pl-0.5">
              {filteredIncidents.map((inc) => {
                const active = selectedIncident?.id === inc.id;
                return (
                  <button
                    key={inc.id}
                    onClick={() => handleSelectIncident(inc.id, inc.incidentCode)}
                    className={cn(
                      "w-full text-right p-4 rounded-2xl transition-all cursor-pointer block",
                      active
                        ? "bg-[#fef2ea] ring-1 ring-[#f2b891]"
                        : "bg-[#f7f8fc] hover:bg-[#eff1f7]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="text-xs font-bold text-[#c85310] tabular-nums"
                      >
                        {inc.incidentCode}
                      </span>
                      <span
                        className={cn(
                          "text-[10px] font-bold px-2.5 py-0.5 rounded-full",
                          active ? "bg-white text-[#c85310]" : STATUS_META[inc.status].cls
                        )}
                      >
                        {STATUS_META[inc.status].label}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-sm font-bold text-[#1a2736]">
                        {inc.incidentType}
                      </span>
                      {inc.isImmediateDanger && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-600 text-white">
                          طوارئ
                        </span>
                      )}
                    </div>

                    <div className="mt-1 text-xs text-[#526275] truncate">
                      {inc.relatedBeneficiaryName
                        ? `الطفل: ${inc.relatedBeneficiaryName}`
                        : "بلاغ عام / مدونة سلوك"}
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#8a97a8]">
                      <span>{inc.reportedByName}</span>
                      <span dir="ltr" className="tabular-nums">
                        {inc.createdAt.split(" ")[0]}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* LEFT BENTO CARD (8 COLS): SPACIOUS INVESTIGATION DOSSIER */}
          {selectedIncident && (
            <div className="xl:col-span-8 space-y-5">
              <div className="surface-panel p-6 lg:p-7 space-y-6">
                {/* Dossier Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#f1f3f8]">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        dir="ltr"
                        className="text-xs font-bold text-[#c85310] bg-[#fef2ea] px-3 py-1 rounded-full tabular-nums"
                      >
                        {selectedIncident.incidentCode}
                      </span>
                      {selectedIncident.isImmediateDanger && (
                        <span className="text-xs font-bold px-3 py-1 rounded-full bg-red-600 text-white">
                          خطر فوري
                        </span>
                      )}
                      {selectedIncident.relatedBeneficiaryId && (
                        <button
                          onClick={() =>
                            openBeneficiary(selectedIncident.relatedBeneficiaryId!)
                          }
                          className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full bg-[#e6f7fb] hover:bg-[#00a5c8] text-[#007591] hover:text-white transition-colors cursor-pointer"
                        >
                          <span>
                            ملف الطفل: {selectedIncident.relatedBeneficiaryName}
                          </span>
                          <ArrowUpLeft className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <h2 className="text-xl font-bold text-[#1a2736]">
                      {selectedIncident.incidentType} — {selectedIncident.location}
                    </h2>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#8a97a8]">
                      <span>
                        المبلّغ:{" "}
                        <strong className="text-[#1a2736]">
                          {selectedIncident.reportedByName}
                        </strong>
                      </span>
                      <span>•</span>
                      <span>
                        وقت الواقعة:{" "}
                        <span dir="ltr" className="tabular-nums">
                          {selectedIncident.incidentDate}
                        </span>
                      </span>
                      <span>•</span>
                      <span>المرفقات: {selectedIncident.attachmentsCount}</span>
                    </div>
                  </div>

                  <select
                    value={selectedIncident.status}
                    onChange={(e) =>
                      updateIncidentStatus(
                        selectedIncident.id,
                        e.target.value as IncidentStatus
                      )
                    }
                    className="h-10 rounded-full bg-[#f4f5f9] hover:bg-[#ebedf4] px-4 text-xs font-bold text-[#1a2736] focus:outline-none shrink-0 cursor-pointer"
                  >
                    <option value="new">جديد</option>
                    <option value="under_investigation">قيد التحقيق</option>
                    <option value="action_taken">إجراء تصحيحي</option>
                    <option value="closed">مغلق قانونياً</option>
                  </select>
                </div>

                {/* Decrypted Testimony Block */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1a2736] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#88b82e]" />
                      <span>إفادة الواقعة (مفكوكة عبر الخادم)</span>
                    </span>
                    <button
                      onClick={() => setShowRawCipher((v) => !v)}
                      className="text-xs font-bold text-[#007591] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span>
                        {showRawCipher
                          ? "عرض النص المقروء"
                          : "معاينة التشفير في Firestore"}
                      </span>
                    </button>
                  </div>

                  {showRawCipher ? (
                    <div
                      dir="ltr"
                      className="p-4 rounded-2xl bg-[#f4f5f9] text-[#526275] text-xs leading-relaxed overflow-x-auto tabular-nums"
                    >
                      <div>
                        cipher: <strong className="text-[#1a2736]">AES-256-GCM</strong>
                      </div>
                      <div className="text-[#c85310] break-all mt-1">
                        encryptedDescription:{" "}
                        {selectedIncident.encryptedDescriptionPreview}
                      </div>
                    </div>
                  ) : (
                    <div className="p-5 rounded-2xl bg-[#f7f8fc] space-y-3">
                      <p className="text-sm text-[#1a2736] leading-7">
                        {selectedIncident.decryptedDescription}
                      </p>
                      <div className="pt-3 border-t border-[#eaeef5] text-xs text-[#526275]">
                        <strong className="text-[#1a2736]">الشهود:</strong>{" "}
                        {selectedIncident.decryptedWitnesses}
                      </div>
                    </div>
                  )}
                </div>

                {/* Immutable Chronology Log */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#1a2736] flex items-center gap-2">
                      <Fingerprint className="w-4 h-4 text-[#e86f25]" />
                      <span>التسلسل الزمني للتحقيق (Chronology)</span>
                    </h3>
                    <span className="text-[11px] font-semibold text-[#8a97a8]">
                      سجل محمي ضد الحذف أو التعديل
                    </span>
                  </div>

                  <div className="space-y-3">
                    {selectedIncident.chronology.map((entry, idx) => (
                      <div
                        key={entry.id}
                        className="rounded-2xl bg-[#f7f8fc] p-4 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-white text-[#1a2736] text-[10px] font-bold flex items-center justify-center tabular-nums shadow-2xs">
                              {idx + 1}
                            </span>
                            <span className="font-bold px-2.5 py-0.5 rounded-full bg-[#fef2ea] text-[#c85310]">
                              {entry.actionType}
                            </span>
                            <span className="font-medium text-[#526275]">
                              {entry.loggedBy}
                            </span>
                          </div>
                          <span
                            dir="ltr"
                            className="text-[11px] text-[#8a97a8] tabular-nums"
                          >
                            {entry.createdAt}
                          </span>
                        </div>
                        <p className="text-sm text-[#1a2736] leading-relaxed pr-8">
                          {entry.decryptedNotes}
                        </p>
                        <div className="flex items-center justify-between text-[11px] text-[#8a97a8] pr-8 pt-1">
                          <span className="truncate">
                            {entry.encryptedHashPreview}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#4f7212] font-bold shrink-0">
                            <Lock className="w-3 h-3" />
                            مختوم
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Soft Rounded Inline Composer */}
                  <form
                    onSubmit={handleAddChronology}
                    className="flex flex-col sm:flex-row gap-2.5 pt-2"
                  >
                    <select
                      value={actionType}
                      onChange={(e) =>
                        setActionType(
                          e.target.value as ChronologyEntry["actionType"]
                        )
                      }
                      className="h-10 rounded-full bg-[#f4f5f9] px-4 text-xs font-bold text-[#1a2736] focus:outline-none cursor-pointer"
                    >
                      <option value="مقابلة">مقابلة تحقيقية</option>
                      <option value="تواصل خارجي">تواصل خارجي</option>
                      <option value="تقييم طوارئ">تقييم طوارئ</option>
                      <option value="قرار إداري">قرار إداري</option>
                      <option value="توثيق دليل">توثيق دليل</option>
                    </select>
                    <input
                      required
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="أضف خطوة أو مقابلة جديدة للتسلسل الزمني..."
                      className="flex-1 h-10 rounded-full bg-[#f4f5f9] focus:bg-white border border-transparent focus:border-[#e86f25] px-4 text-sm text-[#1a2736] focus:outline-none transition-all"
                    />
                    <button
                      type="submit"
                      className="h-10 px-6 rounded-full bg-[#24384d] hover:bg-[#1a2b3c] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>توثيق</span>
                    </button>
                  </form>
                </div>
              </div>

              {/* SIGNATURE NAVY AUDIT STRIP (ECHOES DASHBOARD CALENDAR ACCENT) */}
              {incidentAuditTrail.length > 0 && (
                <div className="rounded-[20px] bg-gradient-to-l from-[#263c52] to-[#1e3144] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                  <div className="flex items-center gap-3 text-xs">
                    <span className="w-8 h-8 rounded-full bg-white/12 flex items-center justify-center text-[#9bc53d] shrink-0">
                      <ShieldCheck className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="font-bold">
                        سجل التدقيق النشط لهذا البلاغ
                      </div>
                      <div className="text-white/75 text-[11px] mt-0.5">
                        آخر وصول: <strong>{incidentAuditTrail[0].actorName}</strong>{" "}
                        — {incidentAuditTrail[0].targetLabel}
                      </div>
                    </div>
                  </div>
                  <span
                    dir="ltr"
                    className="text-xs font-bold text-[#f2a272] tabular-nums"
                  >
                    {incidentAuditTrail[0].timestamp}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
