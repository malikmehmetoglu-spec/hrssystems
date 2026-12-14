"use client";

import React, { useMemo, useState } from "react";
import {
  Download,
  EyeOff,
  FileSpreadsheet,
  Printer,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { STAGE_META } from "@/data/mock-data";
import { generateMealExcelAction } from "@/app/actions/analytics";
import { cn } from "@/lib/utils";

const STAGE_COLORS = ["#94a3b8", "#e86f25", "#00a8cc", "#38bdf8", "#88b82e"];

const MONTHLY_TREND = [
  { month: "يوليو", intake: 14, closed: 6 },
  { month: "أغسطس", intake: 19, closed: 9 },
  { month: "سبتمبر", intake: 17, closed: 12 },
  { month: "أكتوبر", intake: 24, closed: 15 },
  { month: "نوفمبر", intake: 22, closed: 18 },
  { month: "ديسمبر", intake: 27, closed: 21 },
];

export function MealDashboardView() {
  const { beneficiaries, incidents, logAudit, showToast } = useApp();
  const [anonymizeExport, setAnonymizeExport] = useState(true);

  const totalCases = beneficiaries.length;
  const highRisk = beneficiaries.filter((b) => b.riskLevel === "high").length;
  const mediumRisk = beneficiaries.filter((b) => b.riskLevel === "medium").length;
  const lowRisk = beneficiaries.filter((b) => b.riskLevel === "low").length;

  const totalCarePlans = beneficiaries.reduce(
    (acc, b) => acc + b.carePlans.length,
    0
  );
  const completedCarePlans = beneficiaries.reduce(
    (acc, b) => acc + b.carePlans.filter((p) => p.status === "completed").length,
    0
  );
  const carePlanCompletionRate =
    totalCarePlans > 0
      ? Math.round((completedCarePlans / totalCarePlans) * 100)
      : 68;

  const stageSeries = useMemo(() => {
    return STAGE_META.map((s, idx) => {
      const count = beneficiaries.filter((b) => b.stage === s.key).length;
      const pct = totalCases > 0 ? (count / totalCases) * 100 : 0;
      return {
        key: s.key,
        label: s.shortLabel,
        count,
        pct,
        color: STAGE_COLORS[idx],
      };
    });
  }, [beneficiaries, totalCases]);

  const donutRadius = 56;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutSegments = useMemo(() => {
    let cumulativePct = 0;
    return stageSeries.map((seg) => {
      const dashLength = (seg.pct / 100) * donutCircumference;
      const dashOffset = -((cumulativePct / 100) * donutCircumference);
      cumulativePct += seg.pct;
      return { ...seg, dashLength, dashOffset };
    });
  }, [stageSeries, donutCircumference]);

  const govMatrix = useMemo(() => {
    const map: Record<
      string,
      { high: number; medium: number; low: number; total: number }
    > = {};
    beneficiaries.forEach((b) => {
      const g = b.location.governorate;
      if (!map[g]) map[g] = { high: 0, medium: 0, low: 0, total: 0 };
      map[g][b.riskLevel] += 1;
      map[g].total += 1;
    });
    return Object.entries(map).sort((a, b) => b[1].total - a[1].total);
  }, [beneficiaries]);

  const chartW = 500;
  const chartH = 165;
  const padX = 32;
  const padY = 20;
  const maxVal = 30;

  const toPoint = (idx: number, val: number) => {
    const x = padX + (idx / (MONTHLY_TREND.length - 1)) * (chartW - padX * 2);
    const y = chartH - padY - (val / maxVal) * (chartH - padY * 2);
    return { x, y };
  };

  const intakePoints = MONTHLY_TREND.map((d, i) => toPoint(i, d.intake));
  const closedPoints = MONTHLY_TREND.map((d, i) => toPoint(i, d.closed));

  const intakeLinePath = intakePoints
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");
  const intakeAreaPath = `${intakeLinePath} L ${
    intakePoints[intakePoints.length - 1].x
  } ${chartH - padY} L ${intakePoints[0].x} ${chartH - padY} Z`;
  const closedLinePath = closedPoints
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");

  const handleDownloadCsv = async () => {
    const res = await generateMealExcelAction({
      beneficiaries,
      anonymize: anonymizeExport,
    });
    if (!res.ok) return;

    const binary = atob(res.base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = res.fileName;
    a.click();
    URL.revokeObjectURL(url);

    logAudit(
      "EXPORT_REPORT",
      "MEAL-XLSX",
      `تصدير ملف Excel حقيقي (.xlsx) (${anonymizeExport ? "مجهول الهوية" : "داخلي"})`
    );
    showToast(`تم تنزيل ملف ${res.fileName} بنجاح`);
  };

  const handlePrintPdf = () => {
    logAudit("EXPORT_REPORT", "MEAL-PDF", "إصدار تقرير PDF مجمع");
    showToast("تم تجهيز التقرير للطباعة أو الحفظ بصيغة PDF");
    if (typeof window !== "undefined") window.print();
  };

  return (
    <div className="space-y-6">
      {/* EDITORIAL HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0f172a] tracking-tight">
            المراقبة والتقييم والتقارير (MEAL)
          </h2>
          <p className="text-sm text-[#64748b] mt-1">
            إحصائيات مجمعة ومجهولة الهوية من مستند التجميع اللحظي دون كشف بيانات
            شخصية.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="h-9 px-3.5 rounded-xl bg-white border border-[#e9eef4] inline-flex items-center gap-2 text-xs font-semibold text-[#0f172a] cursor-pointer">
            <input
              type="checkbox"
              checked={anonymizeExport}
              onChange={(e) => setAnonymizeExport(e.target.checked)}
              className="accent-[#88b82e]"
            />
            <EyeOff className="w-3.5 h-3.5 text-[#547514]" />
            <span>إخفاء الهوية</span>
          </label>

          <button
            onClick={handleDownloadCsv}
            className="h-9 px-4 rounded-xl bg-[#88b82e] hover:bg-[#75a122] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>تصدير Excel</span>
          </button>

          <button
            onClick={handlePrintPdf}
            className="h-9 px-4 rounded-xl bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>تقرير PDF</span>
          </button>
        </div>
      </div>

      {/* HIGH-CONTRAST METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-panel p-5 border-t-[3px] border-t-[#009ec0]">
          <div className="text-xs font-semibold text-[#647b8c]">إجمالي الحالات</div>
          <div className="mt-2 text-3xl font-extrabold text-[#0f2532] tabular-nums">
            {totalCases}
          </div>
        </div>
        <div className="surface-panel p-5 border-t-[3px] border-t-[#e86f25]">
          <div className="text-xs font-semibold text-[#647b8c]">خطورة مرتفعة</div>
          <div className="mt-2 text-3xl font-extrabold text-[#e86f25] tabular-nums">
            {Math.round((highRisk / Math.max(1, totalCases)) * 100)}%
          </div>
        </div>
        <div className="surface-panel p-5 border-t-[3px] border-t-[#84b328]">
          <div className="text-xs font-semibold text-[#647b8c]">إنجاز خطط الرعاية</div>
          <div className="mt-2 text-3xl font-extrabold text-[#4f7011] tabular-nums">
            {carePlanCompletionRate}%
          </div>
        </div>
        <div className="surface-panel p-5 border-t-[3px] border-t-[#0e3140]">
          <div className="text-xs font-semibold text-[#647b8c]">
            بلاغات الصون (إحصائي)
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#0f2532] tabular-nums">
            {incidents.length}
          </div>
        </div>
      </div>

      {/* SVG CHARTS ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Donut */}
        <div className="lg:col-span-5 surface-panel p-6">
          <h3 className="text-sm font-bold text-[#0f172a] mb-5">
            توزيع الحالات عبر مراحل المسار
          </h3>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
                <circle
                  cx="70"
                  cy="70"
                  r={donutRadius}
                  fill="none"
                  stroke="#f1f5f9"
                  strokeWidth="15"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.key}
                    cx="70"
                    cy="70"
                    r={donutRadius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="15"
                    strokeDasharray={`${seg.dashLength} ${donutCircumference}`}
                    strokeDashoffset={seg.dashOffset}
                  />
                ))}
              </svg>
              <div className="absolute text-center">
                <span className="block text-2xl font-bold text-[#0f172a] tabular-nums">
                  {totalCases}
                </span>
                <span className="block text-[11px] text-[#94a3b8]">ملف</span>
              </div>
            </div>

            <div className="flex-1 w-full space-y-2.5">
              {stageSeries.map((s) => (
                <div
                  key={s.key}
                  className="flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="text-[#475569] font-medium">{s.label}</span>
                  </div>
                  <span className="font-semibold text-[#0f172a] tabular-nums">
                    {s.count} ({Math.round(s.pct)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Trend Area Chart */}
        <div className="lg:col-span-7 surface-panel p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-[#0f172a] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#00a8cc]" />
              <span>مؤشر استقبال الحالات مقابل الإغلاق الناجح</span>
            </h3>
            <div className="flex items-center gap-3 text-xs font-medium">
              <span className="flex items-center gap-1.5 text-[#007a99]">
                <span className="w-2 h-2 rounded-full bg-[#00a8cc]" />
                استقبال
              </span>
              <span className="flex items-center gap-1.5 text-[#547514]">
                <span className="w-2 h-2 rounded-full bg-[#88b82e]" />
                إغلاق
              </span>
            </div>
          </div>

          <svg
            viewBox={`0 0 ${chartW} ${chartH + 14}`}
            className="w-full h-44 overflow-visible"
          >
            <defs>
              <linearGradient id="cgModernArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00a8cc" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#00a8cc" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {[0, 10, 20, 30].map((tick) => {
              const y = chartH - padY - (tick / maxVal) * (chartH - padY * 2);
              return (
                <g key={tick}>
                  <line
                    x1={padX}
                    y1={y}
                    x2={chartW - padX}
                    y2={y}
                    stroke="#eef2f6"
                  />
                  <text
                    x={padX - 8}
                    y={y + 3}
                    fontSize="10"
                    fill="#94a3b8"
                    textAnchor="end"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            <path d={intakeAreaPath} fill="url(#cgModernArea)" />
            <path
              d={intakeLinePath}
              fill="none"
              stroke="#00a8cc"
              strokeWidth="2.5"
            />
            <path
              d={closedLinePath}
              fill="none"
              stroke="#88b82e"
              strokeWidth="2.5"
              strokeDasharray="4 3"
            />

            {MONTHLY_TREND.map((d, i) => {
              const pIn = intakePoints[i];
              const pCl = closedPoints[i];
              return (
                <g key={d.month}>
                  <circle
                    cx={pIn.x}
                    cy={pIn.y}
                    r="3.5"
                    fill="#ffffff"
                    stroke="#00a8cc"
                    strokeWidth="2"
                  />
                  <circle
                    cx={pCl.x}
                    cy={pCl.y}
                    r="3.5"
                    fill="#ffffff"
                    stroke="#88b82e"
                    strokeWidth="2"
                  />
                  <text
                    x={pIn.x}
                    y={chartH + 4}
                    fontSize="10"
                    fill="#64748b"
                    textAnchor="middle"
                  >
                    {d.month}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* MATRIX & EXPORT PREVIEW */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 surface-panel overflow-hidden">
          <div className="px-6 py-4 border-b border-[#eef2f6]">
            <h3 className="text-sm font-bold text-[#0f172a]">
              التوزيع الجغرافي × درجة الخطورة
            </h3>
          </div>
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-[#eef2f6] text-[#94a3b8] font-semibold">
                <th className="py-3 px-6">المحافظة</th>
                <th className="py-3 px-3 text-center">مرتفع</th>
                <th className="py-3 px-3 text-center">متوسط</th>
                <th className="py-3 px-3 text-center">منخفض</th>
                <th className="py-3 px-6 text-left">الإجمالي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f5f9]">
              {govMatrix.map(([gov, counts]) => (
                <tr key={gov}>
                  <td className="py-3 px-6 font-semibold text-[#0f172a]">{gov}</td>
                  <td className="py-3 px-3 text-center font-semibold text-[#e86f25] tabular-nums">
                    {counts.high}
                  </td>
                  <td className="py-3 px-3 text-center text-[#475569] tabular-nums">
                    {counts.medium}
                  </td>
                  <td className="py-3 px-3 text-center text-[#547514] tabular-nums">
                    {counts.low}
                  </td>
                  <td className="py-3 px-6 text-left font-bold text-[#0f172a] tabular-nums">
                    {counts.total}
                  </td>
                </tr>
              ))}
              <tr className="bg-[#f8fafc] font-bold">
                <td className="py-3 px-6">المجموع</td>
                <td className="py-3 px-3 text-center text-[#e86f25] tabular-nums">
                  {highRisk}
                </td>
                <td className="py-3 px-3 text-center tabular-nums">{mediumRisk}</td>
                <td className="py-3 px-3 text-center text-[#547514] tabular-nums">
                  {lowRisk}
                </td>
                <td className="py-3 px-6 text-left tabular-nums">{totalCases}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="xl:col-span-7 surface-panel overflow-hidden">
          <div className="px-6 py-4 border-b border-[#eef2f6] flex items-center justify-between">
            <span className="text-sm font-bold text-[#0f172a] flex items-center gap-2">
              <Download className="w-4 h-4 text-[#00a8cc]" />
              <span>معاينة التصدير للمانحين</span>
            </span>
            <span
              className={cn(
                "text-[11px] font-semibold px-3 py-1 rounded-full inline-flex items-center gap-1",
                anonymizeExport
                  ? "bg-[#f4fae8] text-[#547514]"
                  : "bg-amber-50 text-amber-800"
              )}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {anonymizeExport ? "الهويات مخفية تلقائياً" : "وضع داخلي"}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-[#eef2f6] text-[#94a3b8] font-semibold">
                  <th className="py-3 px-6">الرمز</th>
                  <th className="py-3 px-4">الاسم</th>
                  <th className="py-3 px-4">الهاتف</th>
                  <th className="py-3 px-6">المحافظة والمرحلة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9]">
                {beneficiaries.map((b, idx) => (
                  <tr key={b.id}>
                    <td className="py-3 px-6 font-semibold text-[#007a99] tabular-nums">
                      <span dir="ltr">
                        {anonymizeExport ? `ANON-8F3A-0${idx + 1}` : b.caseCode}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#64748b]">
                      {anonymizeExport ? "••••••••" : b.fullName}
                    </td>
                    <td className="py-3 px-4 text-[#94a3b8] tabular-nums">
                      <span dir="ltr">
                        {anonymizeExport ? "***-***-****" : b.caregiver.phone}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-[#334155]">
                      {b.location.governorate} •{" "}
                      {STAGE_META.find((s) => s.key === b.stage)?.shortLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
