"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  EyeOff,
  KeyRound,
  Lock,
  Paperclip,
  ShieldAlert,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { SafeguardingIncident } from "@/types";
import { cn } from "@/lib/utils";

const INCIDENT_TYPES: SafeguardingIncident["incidentType"][] = [
  "إساءة جسدية",
  "إهمال",
  "استغلال",
  "تنمر",
  "انتهاك مدونة سلوك من موظف",
  "أخرى",
];

export function QuickSafeguardingModal() {
  const {
    quickReportOpen,
    quickReportBeneficiaryId,
    closeQuickReport,
    beneficiaries,
    dropdownConfig,
    createSafeguardingIncident,
  } = useApp();

  const [relatedId, setRelatedId] = useState<string>("");
  const [incidentType, setIncidentType] =
    useState<SafeguardingIncident["incidentType"]>("إهمال");
  const [incidentDate, setIncidentDate] = useState("2026-12-11T13:30");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [witnesses, setWitnesses] = useState("");
  const [isImmediateDanger, setIsImmediateDanger] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [hasAttachment, setHasAttachment] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (quickReportOpen) {
      setRelatedId(quickReportBeneficiaryId || "");
    }
  }, [quickReportOpen, quickReportBeneficiaryId]);

  if (!quickReportOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || submitting) return;
    setSubmitting(true);

    await createSafeguardingIncident({
      relatedBeneficiaryId: relatedId || null,
      incidentType,
      location: location.trim() || "غير محدد",
      isImmediateDanger,
      incidentDate: incidentDate.replace("T", " "),
      description: description.trim(),
      witnesses: witnesses.trim(),
      isAnonymous,
      attachmentsCount: hasAttachment ? 1 : 0,
    });

    setSubmitting(false);
    setDescription("");
    setWitnesses("");
    setLocation("");
    setIsImmediateDanger(false);
    setIsAnonymous(false);
    setHasAttachment(false);
    closeQuickReport();
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0f172a]/35 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-[#cfdbe6] shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        {/* Clean Light Header with Terracotta Brand Accent */}
        <div className="h-1.5 w-full bg-gradient-to-l from-[#e86f25] to-[#d95d14]" />
        <div className="sticky top-0 z-10 bg-gradient-to-l from-[#fef3eb]/85 via-white to-white border-b border-[#e4ecf3] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#e86f25] to-[#d4570e] text-white flex items-center justify-center shrink-0 shadow-sm">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#9c3f08]">
                  بروتوكول الصون الموحّد • Blue Data
                </span>
                <span className="font-mono-code text-[10px] font-bold px-2 py-0.5 rounded bg-[#f2f9e4] text-[#4c6910] border border-[#cde2a0]">
                  AES-256-GCM
                </span>
              </div>
              <h2 className="text-base font-bold text-[#131b24] mt-0.5">
                إيداع بلاغ واقعة صون وحماية طفل
              </h2>
            </div>
          </div>
          <button
            onClick={closeQuickReport}
            className="p-1.5 rounded-lg text-[#64748b] hover:text-[#131b24] hover:bg-[#f2f6fa] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-lg bg-[#f7fafc] border border-[#dce5ee] px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#3b4a59]">
            <KeyRound className="w-4 h-4 text-[#009ec0] shrink-0" />
            <span>
              يُشفّر الوصف والشهود عبر الخادم قبل الحفظ، وتُسقط صلاحية القراءة عن
              حسابك فور الإرسال لحماية سرية البلاغ.
            </span>
          </div>

          <div
            className={cn(
              "rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors",
              isImmediateDanger
                ? "bg-red-50 border-red-300"
                : "bg-[#fef3eb]/65 border-[#f5cda9]"
            )}
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className={cn(
                  "w-4 h-4 shrink-0 mt-0.5",
                  isImmediateDanger ? "text-red-600" : "text-[#e0631a]"
                )}
              />
              <div>
                <div className="text-xs font-bold text-[#131b24]">
                  01. هل يوجد خطر جسدي أو أمني فوري على الطفل الآن؟
                </div>
                <div className="text-[11px] text-[#64748b] mt-0.5">
                  تفعيل هذا الخيار يطلق استدعاء طوارئ عاجل لمسؤول الصون (DSL).
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsImmediateDanger(true)}
                className={cn(
                  "h-8 px-3 rounded-lg text-xs font-bold border cursor-pointer",
                  isImmediateDanger
                    ? "bg-red-600 text-white border-red-700"
                    : "bg-white text-[#3b4a59] border-[#cfdbe6]"
                )}
              >
                نعم — طوارئ
              </button>
              <button
                type="button"
                onClick={() => setIsImmediateDanger(false)}
                className={cn(
                  "h-8 px-3 rounded-lg text-xs font-bold border cursor-pointer",
                  !isImmediateDanger
                    ? "bg-[#131b24] text-white border-[#131b24]"
                    : "bg-white text-[#3b4a59] border-[#cfdbe6]"
                )}
              >
                لا
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[#3b4a59] mb-1">
                02. ارتباط البلاغ بملف مستفيد
              </label>
              <select
                value={relatedId}
                onChange={(e) => setRelatedId(e.target.value)}
                className="w-full h-9 rounded-lg border border-[#cfdbe6] bg-white px-3 text-xs font-semibold focus:outline-none focus:border-[#e0631a]"
              >
                <option value="">بلاغ عام / مدونة سلوك (غير مرتبط بملف طفل)</option>
                {beneficiaries.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.caseCode} — {b.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3b4a59] mb-1">
                تصنيف الواقعة *
              </label>
              <select
                value={incidentType}
                onChange={(e) =>
                  setIncidentType(
                    e.target.value as SafeguardingIncident["incidentType"]
                  )
                }
                className="w-full h-9 rounded-lg border border-[#cfdbe6] bg-white px-3 text-xs font-semibold focus:outline-none focus:border-[#e0631a]"
              >
                {(dropdownConfig.incidentTypes.length > 0
                  ? dropdownConfig.incidentTypes
                  : INCIDENT_TYPES
                ).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3b4a59] mb-1">
                تاريخ ووقت الرصد *
              </label>
              <input
                type="datetime-local"
                required
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full h-9 rounded-lg border border-[#cfdbe6] px-3 text-xs font-mono-code focus:outline-none focus:border-[#e0631a]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3b4a59] mb-1">
                موقع الواقعة بالتحديد *
              </label>
              <input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="مثال: القاعة التدريبية / محيط المدرسة"
                className="w-full h-9 rounded-lg border border-[#cfdbe6] px-3 text-xs focus:outline-none focus:border-[#e0631a]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-[#3b4a59]">
                03. الإفادة الموضوعية الدقيقة لما شوهد أو سُمع *
              </label>
              <span className="font-mono-code text-[10px] text-[#006a82]">
                encryptedDescription
              </span>
            </div>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="دوّن الوقائع المجرّدة والأقوال كما وردت دون تأويل شخصي..."
              className="w-full rounded-lg border border-[#cfdbe6] p-3 text-xs leading-relaxed focus:outline-none focus:border-[#e0631a]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#3b4a59] mb-1">
              بيانات الشهود الحاضرين (إن وجدوا — تُشفر أيضاً)
            </label>
            <input
              value={witnesses}
              onChange={(e) => setWitnesses(e.target.value)}
              placeholder="الأسماء والصفة الوظيفية أو وسيلة التواصل"
              className="w-full h-9 rounded-lg border border-[#cfdbe6] px-3 text-xs focus:outline-none focus:border-[#e0631a]"
            />
          </div>

          <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#3b4a59] cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="accent-[#e0631a]"
              />
              <EyeOff className="w-3.5 h-3.5 text-[#64748b]" />
              <span>حجب هويتي عن سجل التحقيق (بلاغ محمي الهوية)</span>
            </label>

            <button
              type="button"
              onClick={() => setHasAttachment((v) => !v)}
              className={cn(
                "h-8 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer",
                hasAttachment
                  ? "bg-[#eaf8fc] border-[#009ec0] text-[#006a82]"
                  : "border-[#cfdbe6] text-[#526273] hover:bg-[#f7fafc]"
              )}
            >
              <Paperclip className="w-3.5 h-3.5" />
              <span>
                {hasAttachment ? "مرفق دليل (1 ملف مشفر)" : "إرفاق قرينة / صورة"}
              </span>
            </button>
          </div>

          <div className="pt-4 border-t border-[#e4ecf3] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeQuickReport}
              className="h-9 px-4 rounded-lg border border-[#cfdbe6] text-xs font-bold text-[#526273] hover:bg-[#f7fafc] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-5 rounded-lg bg-gradient-to-b from-[#e86f25] to-[#d95d14] hover:from-[#de641b] hover:to-[#c6510e] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>
                {submitting ? "جاري التشفير والإرسال..." : "تشفير وإيداع البلاغ"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
