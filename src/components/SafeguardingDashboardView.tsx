"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowUpLeft,
  Code2,
  FileLock2,
  Fingerprint,
  History,
  KeyRound,
  Lock,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ChronologyEntry, IncidentStatus } from "@/types";
import { cn } from "@/lib/utils";

const STATUS_META: Record<IncidentStatus, { label: string; cls: string }> = {
  new: {
    label: "جديد",
    cls: "bg-[#fef4ec] text-[#b84a0b]",
  },
  under_investigation: {
    label: "قيد التحقيق",
    cls: "bg-[#ecfafd] text-[#007a99]",
  },
  action_taken: {
    label: "إجراء تصحيحي",
    cls: "bg-amber-50 text-amber-800",
  },
  closed: {
    label: "مغلق",
    cls: "bg-[#f4fae8] text-[#547514]",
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
    auditLogs,
    logAudit,
  } = useApp();

  const activeUrgentAlerts = urgentAlerts.filter((a) => !a.acknowledged);

  const [statusFilter, setStatusFilter] = useState<IncidentStatus | "all">("all");
  const [selectedId, setSelectedId] = useState<string>(incidents[0]?.id || "");
  const [showRawCipher, setShowRawCipher] = useState(false);
  const [subView, setSubView] = useState<"console" | "audit">("console");

  const [actionType, setActionType] =
    useState<ChronologyEntry["actionType"]>("مقابلة");
  const [notes, setNotes] = useState("");

  if (currentUser.role !== "safeguarding_lead") {
    return (
      <div className="surface-panel p-12 text-center max-w-lg mx-auto mt-12">
        <div className="w-12 h-12 rounded-2xl bg-[#fef4ec] text-[#e86f25] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-[#0f172a]">
          منطقة معزولة أمنياً — وحدة الصون (DSL)
        </h2>
        <p className="mt-2 text-sm text-[#64748b] leading-relaxed">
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
      actionDate: "2026-12-11 15:18",
      actionType,
      decryptedNotes: notes.trim(),
      loggedBy: `${currentUser.fullName} (DSL)`,
    });
    setNotes("");
  };

  const incidentAuditTrail = selectedIncident
    ? auditLogs.filter((l) => l.targetId === selectedIncident.incidentCode)
    : [];

  return (
    <div className="space-y-6">
      {/* LIVE IMMEDIATE DANGER ALERT BANNER FOR DSL */}
      {activeUrgentAlerts.length > 0 && (
        <div className="rounded-xl bg-red-50 border border-red-300 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-red-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-red-900">
                تنبيه طوارئ فوري ({activeUrgentAlerts.length}) — يتطلب استجابة عاجلة
              </div>
              <div className="text-xs text-red-800 mt-0.5">
                البلاغ <strong>{activeUrgentAlerts[0].incidentCode}</strong> (
                {activeUrgentAlerts[0].incidentType} —{" "}
                {activeUrgentAlerts[0].location})
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                setSelectedId(activeUrgentAlerts[0].incidentId);
                setSubView("console");
                acknowledgeAlert(activeUrgentAlerts[0].id);
              }}
              className="h-8 px-3.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
            >
              فتح وتأكيد الاستلام
            </button>
          </div>
        </div>
      )}

      {/* CLEAN EDITORIAL HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl font-bold text-[#0f172a] tracking-tight">
              إدارة الصون والتحقيقات
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#f4fae8] text-[#547514]">
              <KeyRound className="w-3 h-3" />
              AES-256-GCM مفكوك لـ DSL
            </span>
          </div>
          <p className="text-sm text-[#64748b] mt-1">
            مساحة تحقيق معزولة بسجل تسلسل زمني وتدقيق غير قابل للتعديل أو الحذف.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-[#eef2f6] p-1 self-start sm:self-auto">
          <button
            onClick={() => setSubView("console")}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer",
              subView === "console"
                ? "bg-white text-[#0f172a] shadow-xs"
                : "text-[#64748b] hover:text-[#0f172a]"
            )}
          >
            <FileLock2 className="w-3.5 h-3.5 text-[#e86f25]" />
            <span>البلاغات ({incidents.length})</span>
          </button>
          <button
            onClick={() => setSubView("audit")}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer",
              subView === "audit"
                ? "bg-white text-[#0f172a] shadow-xs"
                : "text-[#64748b] hover:text-[#0f172a]"
            )}
          >
            <History className="w-3.5 h-3.5 text-[#00a8cc]" />
            <span>سجل التدقيق ({auditLogs.length})</span>
          </button>
        </div>
      </div>

      {subView === "audit" ? (
        <div className="surface-panel overflow-hidden">
          <div className="px-6 py-4 border-b border-[#eef2f6] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#0f172a]">
              سجل التدقيق والوصول الأمني (Audit Trail)
            </h3>
            <span className="text-xs font-semibold text-[#547514] bg-[#f4fae8] px-3 py-1 rounded-full">
              غير قابل للتعديل أو الحذف
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-[#eef2f6] text-xs font-semibold text-[#94a3b8]">
                  <th className="py-3.5 px-6">الوقت</th>
                  <th className="py-3.5 px-4">المستخدم</th>
                  <th className="py-3.5 px-4">العملية</th>
                  <th className="py-3.5 px-4">الرمز</th>
                  <th className="py-3.5 px-6">الوصف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#f8fafc]">
                    <td className="py-3.5 px-6 text-xs text-[#64748b] tabular-nums whitespace-nowrap">
                      <span dir="ltr">{log.timestamp}</span>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      <span className="font-semibold text-[#0f172a]">
                        {log.actorName}
                      </span>
                      <span className="text-[#94a3b8] mr-1.5">
                        ({log.actorRole})
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#f1f5f9] text-[#475569]">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-[#007a99] tabular-nums">
                      <span dir="ltr">{log.targetId}</span>
                    </td>
                    <td className="py-3.5 px-6 text-xs text-[#475569]">
                      {log.targetLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* UNIFIED MASTER-DETAIL SPLIT SURFACE (HIGH-CLARITY LIGHT THEME) */
        <div className="surface-panel border-t-[4px] border-t-[#e86f25] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[640px]">
          {/* RIGHT PANE (4 COLS): DISTINCT TINTED TRIAGE INBOX */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-l border-[#d3dfe9] flex flex-col bg-[#f2f6fa]">
            <div className="p-4 border-b border-[#d3dfe9] bg-[#e9f0f6] flex flex-wrap gap-1.5">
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
                    "px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border",
                    statusFilter === f.k
                      ? "bg-[#e86f25] text-white border-[#c85610] shadow-xs"
                      : "bg-white text-[#3b5263] border-[#cbd7e3] hover:border-[#e86f25]"
                  )}
                >
                  {f.l}
                </button>
              ))}
            </div>

            <div className="divide-y divide-[#d8e3ed] flex-1 overflow-y-auto">
              {filteredIncidents.map((inc) => {
                const active = selectedIncident?.id === inc.id;
                return (
                  <button
                    key={inc.id}
                    onClick={() => handleSelectIncident(inc.id, inc.incidentCode)}
                    className={cn(
                      "w-full text-right p-4 transition-colors cursor-pointer block relative",
                      active
                        ? "bg-white shadow-xs"
                        : "bg-[#f2f6fa] hover:bg-white/75"
                    )}
                  >
                    {active && (
                      <span className="absolute right-0 top-0 bottom-0 w-1 bg-[#e86f25]" />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="text-xs font-bold text-[#b84a0b] tabular-nums"
                      >
                        {inc.incidentCode}
                      </span>
                      <span
                        className={cn(
                          "text-[11px] font-semibold px-2.5 py-0.5 rounded-full",
                          STATUS_META[inc.status].cls
                        )}
                      >
                        {STATUS_META[inc.status].label}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-sm font-bold text-[#0f172a]">
                        {inc.incidentType}
                      </span>
                      {inc.isImmediateDanger && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-600 text-white">
                          <AlertTriangle className="w-2.5 h-2.5" />
                          طوارئ
                        </span>
                      )}
                    </div>

                    <div className="mt-1 text-xs text-[#64748b] truncate">
                      {inc.relatedBeneficiaryName
                        ? `الطفل: ${inc.relatedBeneficiaryName}`
                        : "بلاغ عام / مدونة سلوك"}
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[11px] text-[#94a3b8]">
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

          {/* LEFT PANE (8 COLS): SPACIOUS INVESTIGATION DOSSIER */}
          {selectedIncident && (
            <div className="lg:col-span-8 p-6 lg:p-8 space-y-7 bg-white">
              {/* Dossier Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-[#f1f5f9]">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      dir="ltr"
                      className="text-xs font-bold text-[#b84a0b] bg-[#fef4ec] px-2.5 py-1 rounded-full tabular-nums"
                    >
                      {selectedIncident.incidentCode}
                    </span>
                    {selectedIncident.isImmediateDanger && (
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-600 text-white">
                        خطر فوري — استجابة عاجلة
                      </span>
                    )}
                    {selectedIncident.relatedBeneficiaryId && (
                      <button
                        onClick={() =>
                          openBeneficiary(selectedIncident.relatedBeneficiaryId!)
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full bg-[#ecfafd] hover:bg-[#00a8cc] text-[#007a99] hover:text-white transition-colors cursor-pointer"
                      >
                        <span>
                          ملف الطفل: {selectedIncident.relatedBeneficiaryName}
                        </span>
                        <ArrowUpLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <h3 className="text-xl font-bold text-[#0f172a]">
                    {selectedIncident.incidentType} — {selectedIncident.location}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748b]">
                    <span>
                      المبلّغ:{" "}
                      <strong className="text-[#0f172a]">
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
                  className="h-9 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-xs font-semibold text-[#0f172a] focus:outline-none focus:border-[#e86f25] shrink-0 cursor-pointer"
                >
                  <option value="new">جديد</option>
                  <option value="under_investigation">قيد التحقيق</option>
                  <option value="action_taken">إجراء تصحيحي</option>
                  <option value="closed">مغلق قانونياً</option>
                </select>
              </div>

              {/* Decrypted Testimony Block (Clean, Spacious, Zero Nested Clutter) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#0f172a] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#88b82e]" />
                    <span>إفادة الواقعة المشفّرة</span>
                  </span>
                  <button
                    onClick={() => setShowRawCipher((v) => !v)}
                    className="text-xs font-semibold text-[#007a99] hover:underline inline-flex items-center gap-1 cursor-pointer"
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
                    className="p-4 rounded-2xl bg-[#f8fafc] text-[#334155] text-xs leading-relaxed overflow-x-auto tabular-nums"
                  >
                    <div>
                      cipher: <strong>AES-256-GCM</strong>
                    </div>
                    <div className="text-[#b84a0b] break-all mt-1">
                      encryptedDescription: {selectedIncident.encryptedDescriptionPreview}
                    </div>
                    <div className="text-[#64748b] mt-1">
                      iv: 9f2c84e10b3a77d241c8e902 • authTag: d4e812a9c05f331b
                    </div>
                  </div>
                ) : (
                  <div className="p-5 rounded-xl bg-[#f2f6fa] border border-[#d3dfe9] space-y-3">
                    <p className="text-sm text-[#0f2532] leading-7 font-medium">
                      {selectedIncident.decryptedDescription}
                    </p>
                    <div className="pt-3 border-t border-[#d3dfe9] text-xs text-[#3b5263]">
                      <strong className="text-[#0f2532]">الشهود:</strong>{" "}
                      {selectedIncident.decryptedWitnesses}
                    </div>
                  </div>
                )}
              </div>

              {/* Immutable Chronology Log */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#0f172a] flex items-center gap-2">
                    <Fingerprint className="w-4 h-4 text-[#e86f25]" />
                    <span>التسلسل الزمني للتحقيق (Chronology)</span>
                  </h4>
                  <span className="text-[11px] font-medium text-[#94a3b8]">
                    سجل محمي ضد الحذف أو التعديل
                  </span>
                </div>

                <div className="space-y-3 border-r-2 border-[#f5cda9] pr-5">
                  {selectedIncident.chronology.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className="rounded-xl bg-[#f6f9fc] border border-[#d3dfe9] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#94a3b8] tabular-nums">
                            #{String(idx + 1).padStart(2, "0")}
                          </span>
                          <span className="font-semibold px-2.5 py-0.5 rounded-full bg-[#fef4ec] text-[#b84a0b]">
                            {entry.actionType}
                          </span>
                          <span className="font-medium text-[#475569]">
                            {entry.loggedBy}
                          </span>
                        </div>
                        <span
                          dir="ltr"
                          className="text-[11px] text-[#94a3b8] tabular-nums"
                        >
                          {entry.createdAt}
                        </span>
                      </div>
                      <p className="text-sm text-[#0f172a] leading-relaxed">
                        {entry.decryptedNotes}
                      </p>
                      <div className="flex items-center justify-between text-[11px] text-[#94a3b8] pt-1">
                        <span className="truncate">{entry.encryptedHashPreview}</span>
                        <span className="inline-flex items-center gap-1 text-[#547514] font-semibold shrink-0">
                          <Lock className="w-3 h-3" />
                          مختوم
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Clean Inline Chronology Composer */}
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
                    className="h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3 text-xs font-semibold text-[#0f172a]"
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
                    placeholder="إضافة خطوة أو مقابلة جديدة للتسلسل الزمني..."
                    className="flex-1 h-10 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] px-3.5 text-sm focus:bg-white focus:outline-none focus:border-[#e86f25]"
                  />
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-xl bg-[#e86f25] hover:bg-[#d65f17] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>توثيق</span>
                  </button>
                </form>
              </div>

              {/* Whisper-Quiet Incident Access Audit Trail */}
              {incidentAuditTrail.length > 0 && (
                <div className="pt-5 border-t border-[#f1f5f9] flex flex-wrap items-center justify-between gap-2 text-xs text-[#94a3b8]">
                  <span>
                    آخر وصول مسجّل لهذا البلاغ:{" "}
                    <strong className="text-[#475569]">
                      {incidentAuditTrail[0].actorName}
                    </strong>{" "}
                    — {incidentAuditTrail[0].targetLabel}
                  </span>
                  <span dir="ltr" className="tabular-nums">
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
