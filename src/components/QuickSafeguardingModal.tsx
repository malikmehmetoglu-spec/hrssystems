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
  const [incidentDate, setIncidentDate] = useState("2026-12-14T20:30");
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
    <div className="fixed inset-0 z-50 bg-[#1a2736]/35 backdrop-blur-[3px] flex items-center justify-center p-4">
      <div className="bg-white rounded-[26px] shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto border border-[#edf0f5]">
        {/* Soft Warm-Peach Bento Modal Header */}
        <div className="sticky top-0 z-10 bg-gradient-to-l from-[#fde9d9]/75 via-[#fef5ee] to-white px-6 py-5 border-b border-[#f3ebe4] flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#e86f25] text-white flex items-center justify-center shrink-0 shadow-[0_6px_14px_-3px_rgba(232,111,37,0.4)]">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#c85310]">
                  بروتوكول الصون • Blue Data
                </span>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#f0f8e2] text-[#4f7212]">
                  AES-256-GCM
                </span>
              </div>
              <h2 className="text-lg font-bold text-[#1a2736] mt-0.5">
                إبلاغ سريع عن واقعة صون
              </h2>
            </div>
          </div>

          <button
            onClick={closeQuickReport}
            className="w-9 h-9 rounded-full bg-white/80 hover:bg-[#f4f5f9] text-[#526275] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Encryption Assurance Pill */}
          <div className="rounded-2xl bg-[#f4f5f9] px-4 py-3 flex items-center gap-3 text-xs text-[#526275]">
            <div className="w-7 h-7 rounded-full bg-white text-[#00a5c8] flex items-center justify-center shrink-0 shadow-2xs">
              <KeyRound className="w-3.5 h-3.5" />
            </div>
            <span className="leading-relaxed">
              يُشفّر البلاغ تلقائياً عبر الخادم قبل الحفظ، ويُحجب محتواه عن حسابك
              فور الإرسال ليبقى متاحاً لـ <strong>مسؤول الصون (DSL)</strong> فقط.
            </span>
          </div>

          {/* Soft Immediate Danger Switch */}
          <div
            className={cn(
              "rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors",
              isImmediateDanger ? "bg-red-50 ring-1 ring-red-200" : "bg-[#fef2ea]/75"
            )}
          >
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  "w-9 h-9 rounded-xl flex items-center justify-center shrink-0",
                  isImmediateDanger
                    ? "bg-red-600 text-white"
                    : "bg-white text-[#e86f25]"
                )}
              >
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#1a2736]">
                  هل الطفل في خطر فوري الآن؟
                </div>
                <div className="text-[11px] text-[#526275] mt-0.5">
                  عند التفعيل يُرسل تنبيه طوارئ مباشر لمسؤول الصون (DSL).
                </div>
              </div>
            </div>

            <div className="inline-flex rounded-full bg-white p-1 shadow-2xs shrink-0 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setIsImmediateDanger(true)}
                className={cn(
                  "h-8 px-4 rounded-full text-xs font-bold transition-all cursor-pointer",
                  isImmediateDanger
                    ? "bg-red-600 text-white"
                    : "text-[#526275] hover:text-[#1a2736]"
                )}
              >
                نعم — طوارئ
              </button>
              <button
                type="button"
                onClick={() => setIsImmediateDanger(false)}
                className={cn(
                  "h-8 px-4 rounded-full text-xs font-bold transition-all cursor-pointer",
                  !isImmediateDanger
                    ? "bg-[#24384d] text-white"
                    : "text-[#526275] hover:text-[#1a2736]"
                )}
              >
                لا
              </button>
            </div>
          </div>

          {/* Clean Borderless-Feel Soft Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#526275] mb-1.5">
                ارتباط البلاغ بملف طفل
              </label>
              <select
                value={relatedId}
                onChange={(e) => setRelatedId(e.target.value)}
                className="w-full h-11 rounded-2xl bg-[#f4f5f9] focus:bg-white border border-transparent focus:border-[#00a5c8] px-4 text-xs font-semibold text-[#1a2736] focus:outline-none transition-all"
              >
                <option value="">بلاغ عام / مدونة سلوك (غير مرتبط بطفل)</option>
                {beneficiaries.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.caseCode} — {b.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#526275] mb-1.5">
                نوع الواقعة *
              </label>
              <select
                value={incidentType}
                onChange={(e) =>
                  setIncidentType(
                    e.target.value as SafeguardingIncident["incidentType"]
                  )
                }
                className="w-full h-11 rounded-2xl bg-[#f4f5f9] focus:bg-white border border-transparent focus:border-[#00a5c8] px-4 text-xs font-semibold text-[#1a2736] focus:outline-none transition-all"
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
              <label className="block text-xs font-bold text-[#526275] mb-1.5">
                تاريخ ووقت الواقعة *
              </label>
              <input
                type="datetime-local"
                required
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full h-11 rounded-2xl bg-[#f4f5f9] focus:bg-white border border-transparent focus:border-[#00a5c8] px-4 text-xs font-medium text-[#1a2736] focus:outline-none transition-all tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#526275] mb-1.5">
                مكان الواقعة *
              </label>
              <input
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="مثال: المركز المجتمعي / دمشق"
                className="w-full h-11 rounded-2xl bg-[#f4f5f9] focus:bg-white border border-transparent focus:border-[#00a5c8] px-4 text-xs text-[#1a2736] focus:outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#526275] mb-1.5">
              وصف موضوعي ودقيق لما حدث أو شوهد * (يُشفر تلقائياً)
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="دوّن الوقائع بدقة وموضوعية دون استنتاجات شخصية..."
              className="w-full rounded-2xl bg-[#f4f5f9] focus:bg-white border border-transparent focus:border-[#e86f25] p-4 text-sm text-[#1a2736] leading-relaxed focus:outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#526275] mb-1.5">
              أسماء الشهود (إن وجدوا — تُشفر أيضاً)
            </label>
            <input
              value={witnesses}
              onChange={(e) => setWitnesses(e.target.value)}
              placeholder="الأسماء ووسيلة التواصل إن وجدت"
              className="w-full h-11 rounded-2xl bg-[#f4f5f9] focus:bg-white border border-transparent focus:border-[#00a5c8] px-4 text-xs text-[#1a2736] focus:outline-none transition-all"
            />
          </div>

          {/* Anonymity & Attachment Pills */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#526275] cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="accent-[#e86f25] w-4 h-4"
              />
              <EyeOff className="w-4 h-4 text-[#8a97a8]" />
              <span>إخفاء هويتي عن المحقق (بلاغ مجهول)</span>
            </label>

            <button
              type="button"
              onClick={() => setHasAttachment((v) => !v)}
              className={cn(
                "h-9 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer",
                hasAttachment
                  ? "bg-[#e6f7fb] text-[#007591]"
                  : "bg-[#f4f5f9] text-[#526275] hover:bg-[#ebedf4]"
              )}
            >
              <Paperclip className="w-3.5 h-3.5" />
              <span>
                {hasAttachment ? "مرفق دليل (1 ملف مشفر)" : "إرفاق دليل / صورة"}
              </span>
            </button>
          </div>

          {/* Rounded-Full Action Footer */}
          <div className="pt-4 border-t border-[#f1f3f8] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={closeQuickReport}
              className="h-10 px-5 rounded-full bg-[#f4f5f9] hover:bg-[#ebedf4] text-xs font-bold text-[#526275] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-6 rounded-full bg-[#24384d] hover:bg-[#1a2b3c] text-white text-xs font-bold inline-flex items-center gap-2 shadow-[0_6px_16px_-4px_rgba(36,56,77,0.4)] cursor-pointer disabled:opacity-60"
            >
              <Lock className="w-3.5 h-3.5 text-[#f2a272]" />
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
