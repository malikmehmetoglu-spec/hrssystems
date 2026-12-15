"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Plus,
  ShieldAlert,
  Target,
  Users,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { STAGE_META } from "@/data/mock-data";
import { cn } from "@/lib/utils";

const MONTH_LABELS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

const WEEKDAYS = ["س", "ح", "ن", "ث", "ر", "خ", "ج"];

export function DashboardHomeView() {
  const {
    currentUser,
    beneficiaries,
    visibleBeneficiaries,
    setActiveSection,
    openBeneficiary,
    openQuickReport,
  } = useApp();

  const [selectedDay, setSelectedDay] = useState(14);
  const [calendarTab, setCalendarTab] = useState<"today" | "visits">("today");

  const list =
    visibleBeneficiaries.length > 0 ? visibleBeneficiaries : beneficiaries;

  const activeCasesCount = list.filter((b) => b.stage !== "closed").length;
  const totalSessions = list.reduce((acc, b) => acc + b.sessions.length, 0);
  const totalPlans = list.reduce((acc, b) => acc + b.carePlans.length, 0);
  const highRiskCount = list.filter(
    (b) => b.riskLevel === "high" && b.stage !== "closed"
  ).length;

  const maleCount = list.filter((b) => b.gender === "male").length;
  const femaleCount = list.filter((b) => b.gender === "female").length;
  const totalChildren = maleCount + femaleCount;
  const malePct =
    totalChildren > 0 ? Math.round((maleCount / totalChildren) * 1000) / 10 : 0;
  const femalePct =
    totalChildren > 0
      ? Math.round((femaleCount / totalChildren) * 1000) / 10
      : 0;

  // Dynamic Monthly Intake computed strictly from live Supabase records
  const monthlyStats = useMemo(() => {
    const counts = new Array(12).fill(0);
    list.forEach((b) => {
      const m = parseInt((b.createdAt || "").split("-")[1] || "0", 10);
      if (m >= 1 && m <= 12) counts[m - 1] += 1;
    });
    return MONTH_LABELS.map((month, idx) => ({ month, cases: counts[idx] }));
  }, [list]);
  const maxMonthlyCount = Math.max(1, ...monthlyStats.map((m) => m.cases));

  // Dynamic Session Days & Agenda from live Supabase follow-up sessions
  const liveSessions = useMemo(() => {
    return list.flatMap((b) =>
      b.sessions.map((s) => ({
        time: s.sessionDate,
        title: `${b.fullName} — ${s.summary}`,
        sub: `${b.location.governorate}، ${b.location.area}`,
        sessionType: s.sessionType,
        day: parseInt((s.sessionDate || "").split("-")[2] || "0", 10),
      }))
    );
  }, [list]);

  const sessionDays = useMemo(() => {
    const s = new Set<number>();
    liveSessions.forEach((item) => {
      if (item.day >= 1 && item.day <= 31) s.add(item.day);
    });
    return s;
  }, [liveSessions]);

  const scheduleItems = useMemo(() => {
    if (calendarTab === "visits") {
      return liveSessions
        .filter((s) => s.sessionType === "home_visit")
        .slice(0, 3);
    }
    return liveSessions.slice(0, 3);
  }, [calendarTab, liveSessions]);

  // Donut math
  const r = 54;
  const c = 2 * Math.PI * r;
  const maleDash = (malePct / 100) * c;
  const femaleDash = (femalePct / 100) * c;

  const firstName = currentUser.fullName.split(" ")[0] || currentUser.fullName;

  // December 2026 starts on Tuesday (offset = 3 in Sat-Fri grid)
  const calendarCells = useMemo(() => {
    const cells: { day: number; currentMonth: boolean }[] = [
      { day: 28, currentMonth: false },
      { day: 29, currentMonth: false },
      { day: 30, currentMonth: false },
    ];
    for (let d = 1; d <= 31; d++) {
      cells.push({ day: d, currentMonth: true });
    }
    cells.push({ day: 1, currentMonth: false });
    return cells;
  }, []);

  return (
    <div className="space-y-6">
      {/* TOP GREETING ROW + ROUNDED PILL ACTIONS (REFERENCE-MATCHED) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1a2736] tracking-tight">
            أهلاً بك، {firstName}
          </h1>
          <p className="text-xs font-medium text-[#8a97a8] mt-1">
            الاثنين، 14 ديسمبر 2026 • {currentUser.department}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="h-10 px-4 rounded-full bg-white border border-[#edf0f5] text-xs font-semibold text-[#526275] inline-flex items-center shadow-2xs">
            سوريا • الربع الرابع 2026
          </span>

          {currentUser.role !== "meal_officer" &&
            currentUser.role !== "system_admin" && (
              <button
                onClick={() => setActiveSection("cases")}
                className="h-10 px-4 rounded-full bg-white hover:bg-[#f7f8fc] border border-[#edf0f5] text-xs font-semibold text-[#1a2736] inline-flex items-center shadow-2xs transition-colors cursor-pointer"
              >
                بيانات الأطفال
              </button>
            )}

          <button
            onClick={() =>
              currentUser.role === "safeguarding_lead"
                ? setActiveSection("safeguarding")
                : currentUser.role === "system_admin"
                ? setActiveSection("admin")
                : setActiveSection("cases")
            }
            className="h-10 px-5 rounded-full bg-[#24384d] hover:bg-[#1a2b3c] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_4px_14px_rgba(36,56,77,0.28)] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>
              {currentUser.role === "safeguarding_lead"
                ? "صندوق الصون"
                : currentUser.role === "system_admin"
                ? "إدارة الموظفين"
                : "إدارة الحالات"}
            </span>
          </button>
        </div>
      </div>

      {/* ASYMMETRIC BENTO GRID: RIGHT 8 COLS + LEFT 4 COLS ACCENT COLUMN */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* MAIN CONTENT BENTO COLUMN (8 COLS) */}
        <div className="xl:col-span-8 space-y-5">
          {/* ROW 1: 4 SOFT BENTO KPI CARDS WITH PASTEL ICON TILES */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="surface-panel p-5 flex flex-col justify-between min-h-[132px]">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-[#526275]">
                  الحالات النشطة
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#fef2ea] text-[#e86f25] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-bold text-[#1a2736] tabular-nums">
                  {activeCasesCount}
                </div>
                <div className="text-[11px] text-[#8a97a8] mt-0.5">
                  طفل تحت المتابعة
                </div>
              </div>
            </div>

            <div className="surface-panel p-5 flex flex-col justify-between min-h-[132px]">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-[#526275]">
                  جلسات المتابعة
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#f0f8e2] text-[#88b82e] flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-bold text-[#1a2736] tabular-nums">
                  {totalSessions}
                </div>
                <div className="text-[11px] text-[#8a97a8] mt-0.5">
                  زيارة وجلسة موثّقة
                </div>
              </div>
            </div>

            <div className="surface-panel p-5 flex flex-col justify-between min-h-[132px]">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-[#526275]">
                  أهداف الرعاية
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#e6f7fb] text-[#00a5c8] flex items-center justify-center shrink-0">
                  <Target className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-bold text-[#1a2736] tabular-nums">
                  {totalPlans}
                </div>
                <div className="text-[11px] text-[#8a97a8] mt-0.5">
                  هدف تدخل نشط
                </div>
              </div>
            </div>

            <div className="surface-panel p-5 flex flex-col justify-between min-h-[132px]">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-[#526275]">
                  خطورة مرتفعة
                </span>
                <div className="w-9 h-9 rounded-xl bg-[#eef2f7] text-[#24384d] flex items-center justify-center shrink-0">
                  <AlertCircle className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-bold text-[#e86f25] tabular-nums">
                  {highRiskCount}
                </div>
                <div className="text-[11px] text-[#8a97a8] mt-0.5">
                  أولوية قصوى وعاجلة
                </div>
              </div>
            </div>
          </div>

          {/* ROW 2: MONTHLY BAR/LINE CHART + THICK RING DONUT CHART */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Monthly Cases Intake Chart (7 Cols) */}
            <div className="lg:col-span-7 surface-panel p-6">
              <div className="flex items-start justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-sm font-bold text-[#1a2736]">
                    استقبال الحالات الشهري
                  </h2>
                  <p className="text-xs text-[#8a97a8] mt-0.5">
                    إجمالي الحالات المسجلة في قاعدة البيانات:{" "}
                    <strong className="text-[#1a2736]">{list.length} حالة</strong>
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#526275]">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#00a5c8]" />
                  حالات جديدة
                </span>
              </div>

              {/* Clean Bar Chart with Soft Gridlines */}
              <div className="h-[195px] flex flex-col justify-between">
                <div className="flex-1 flex items-end justify-between gap-2 border-b border-[#edf0f5] pb-2 pt-4 relative">
                  {/* Subtle horizontal gridlines */}
                  <div className="pointer-events-none absolute inset-x-0 top-4 bottom-2 flex flex-col justify-between">
                    <div className="border-t border-dashed border-[#edf0f5]" />
                    <div className="border-t border-dashed border-[#edf0f5]" />
                    <div className="border-t border-dashed border-[#edf0f5]" />
                  </div>

                  {monthlyStats.map((item, idx) => {
                    const heightPct =
                      item.cases > 0
                        ? Math.max(12, Math.round((item.cases / maxMonthlyCount) * 100))
                        : 4;
                    const isLatest = idx === monthlyStats.length - 1;
                    return (
                      <div
                        key={item.month}
                        className="relative z-10 flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                      >
                        <span className="text-[10px] font-bold text-[#526275] opacity-0 group-hover:opacity-100 transition-opacity tabular-nums">
                          {item.cases}
                        </span>
                        <div
                          className={cn(
                            "w-full max-w-[18px] rounded-t-full transition-all",
                            item.cases === 0
                              ? "bg-[#edf0f5]"
                              : isLatest
                              ? "bg-[#e86f25]"
                              : idx % 3 === 0
                              ? "bg-[#88b82e]/85"
                              : "bg-[#00a5c8]/85 group-hover:bg-[#00a5c8]"
                          )}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between pt-2 text-[10px] font-medium text-[#8a97a8]">
                  {monthlyStats.map((item) => (
                    <span key={item.month} className="flex-1 text-center truncate">
                      {item.month.slice(0, 3)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Thick Ring Donut Chart (5 Cols — Exact Reference Visual!) */}
            <div className="lg:col-span-5 surface-panel p-6 flex flex-col justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#1a2736]">
                  توزيع المستفيدين
                </h2>
                <p className="text-xs text-[#8a97a8] mt-0.5">
                  حسب الجنس المسجّل
                </p>
              </div>

              <div className="my-4 flex items-center justify-center">
                <div className="relative w-36 h-36 flex items-center justify-center">
                  <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
                    <circle
                      cx="70"
                      cy="70"
                      r={r}
                      fill="none"
                      stroke="#eef0f6"
                      strokeWidth="16"
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r={r}
                      fill="none"
                      stroke="#24384d"
                      strokeWidth="16"
                      strokeDasharray={`${maleDash} ${c}`}
                      strokeDashoffset={0}
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r={r}
                      fill="none"
                      stroke="#f2a272"
                      strokeWidth="16"
                      strokeDasharray={`${femaleDash} ${c}`}
                      strokeDashoffset={-maleDash}
                    />
                  </svg>
                  <div className="absolute text-center">
                    <span className="block text-2xl font-bold text-[#1a2736] tabular-nums">
                      {list.length}
                    </span>
                    <span className="block text-[11px] text-[#8a97a8]">
                      إجمالي الأطفال
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#f3f5f9]">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-[#526275] font-medium">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#24384d]" />
                    ذكور ({maleCount})
                  </span>
                  <span className="font-bold text-[#1a2736] tabular-nums">
                    {malePct}%
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-[#526275] font-medium">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#f2a272]" />
                    إناث ({femaleCount})
                  </span>
                  <span className="font-bold text-[#1a2736] tabular-nums">
                    {femalePct}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ROW 3: RECENT CASES & UPDATES BOARD (REFERENCE BOTTOM CARD) */}
          <div className="surface-panel p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-bold text-[#1a2736]">
                  أحدث ملفات الحالات والتحديثات
                </h2>
                <p className="text-xs text-[#8a97a8] mt-0.5">
                  وصول مباشر لآخر الملفات المسندة وحالة مراحلها
                </p>
              </div>
              {currentUser.role !== "meal_officer" &&
                currentUser.role !== "system_admin" && (
                  <button
                    onClick={() => setActiveSection("cases")}
                    className="text-xs font-bold text-[#e86f25] hover:underline cursor-pointer"
                  >
                    عرض الكل
                  </button>
                )}
            </div>

            <div className="divide-y divide-[#f3f5f9]">
              {list.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm text-[#8a97a8]">
                    قاعدة البيانات جاهزة وفارغة — لم يتم تسجيل أي حالة طفل بعد.
                  </p>
                  {currentUser.role !== "meal_officer" &&
                    currentUser.role !== "system_admin" && (
                      <button
                        onClick={() => setActiveSection("cases")}
                        className="h-9 px-5 rounded-full bg-[#00a5c8] hover:bg-[#008fae] text-white text-xs font-bold cursor-pointer"
                      >
                        + تسجيل أول حالة طفل
                      </button>
                    )}
                </div>
              ) : (
                list.slice(0, 4).map((ben, idx) => {
                const avatarColors = [
                  "bg-[#88b82e] text-white",
                  "bg-[#00a5c8] text-white",
                  "bg-[#e86f25] text-white",
                  "bg-[#24384d] text-white",
                ];
                const stageLabel =
                  STAGE_META.find((s) => s.key === ben.stage)?.shortLabel || "";
                return (
                  <div
                    key={ben.id}
                    className="py-3.5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={cn(
                          "w-10 h-10 rounded-full font-bold text-xs flex items-center justify-center shrink-0",
                          avatarColors[idx % avatarColors.length]
                        )}
                      >
                        {ben.fullName.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#1a2736] truncate">
                          {ben.fullName} — {stageLabel}
                        </div>
                        <div className="text-xs text-[#8a97a8] mt-0.5 truncate">
                          {ben.location.governorate}، {ben.location.area} •{" "}
                          <span dir="ltr" className="tabular-nums">
                            {ben.updatedAt}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={cn(
                          "px-3 py-1 rounded-full text-[11px] font-bold",
                          ben.riskLevel === "high"
                            ? "bg-[#fef2ea] text-[#c85310]"
                            : ben.riskLevel === "medium"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-[#f0f8e2] text-[#4f7212]"
                        )}
                      >
                        {ben.riskLevel === "high"
                          ? "عاجل"
                          : ben.riskLevel === "medium"
                          ? "متوسط"
                          : "مستقر"}
                      </span>

                      {currentUser.role !== "meal_officer" &&
                        currentUser.role !== "system_admin" && (
                          <button
                            onClick={() => openBeneficiary(ben.id)}
                            className="h-8 px-4 rounded-full bg-[#f4f5f9] hover:bg-[#24384d] text-[#1a2736] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            عرض
                          </button>
                        )}
                    </div>
                  </div>
                );
              }))}
            </div>
          </div>
        </div>

        {/* LEFT ACCENT SIDE COLUMN (4 COLS — SIGNATURE NAVY CALENDAR + WARM PEACH CARD) */}
        <div className="xl:col-span-4 space-y-5">
          {/* 1. DEEP NAVY-SLATE INTERACTIVE CALENDAR & SCHEDULE WIDGET */}
          <div className="rounded-[24px] bg-gradient-to-br from-[#263c52] via-[#213549] to-[#1a2b3c] text-white p-6 shadow-[0_14px_32px_-10px_rgba(26,43,60,0.4)] space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-4 h-4 text-[#f5b489]" />
                <h2 className="text-sm font-bold">تقويم الجلسات والمتابعة</h2>
              </div>
              <button
                onClick={() => setActiveSection("cases")}
                title="إضافة جلسة جديدة"
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Segmented Pill Tabs */}
            <div className="grid grid-cols-2 gap-1.5 bg-white/10 p-1 rounded-full">
              <button
                onClick={() => setCalendarTab("today")}
                className={cn(
                  "h-8 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                  calendarTab === "today"
                    ? "bg-white text-[#1a2736] shadow-xs"
                    : "text-white/80 hover:text-white"
                )}
              >
                <span>اليوم</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#f4f5f9] text-[#1a2736]">
                  {liveSessions.length}
                </span>
              </button>
              <button
                onClick={() => setCalendarTab("visits")}
                className={cn(
                  "h-8 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer",
                  calendarTab === "visits"
                    ? "bg-white text-[#1a2736] shadow-xs"
                    : "text-white/80 hover:text-white"
                )}
              >
                <span>زيارات ميدانية</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/15">
                  {liveSessions.filter((s) => s.sessionType === "home_visit").length}
                </span>
              </button>
            </div>

            {/* Month Bar */}
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-white">ديسمبر 2026</span>
              <div className="flex items-center gap-1">
                <button className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer">
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button className="w-6 h-6 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer">
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-white/55 mb-2">
                {WEEKDAYS.map((w) => (
                  <span key={w}>{w}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {calendarCells.map((cell, idx) => {
                  const isSelected = cell.currentMonth && cell.day === selectedDay;
                  const hasEvent =
                    cell.currentMonth && sessionDays.has(cell.day);
                  return (
                    <button
                      key={idx}
                      disabled={!cell.currentMonth}
                      onClick={() => setSelectedDay(cell.day)}
                      className={cn(
                        "h-8 w-8 mx-auto rounded-full text-xs font-semibold flex flex-col items-center justify-center relative transition-all tabular-nums",
                        !cell.currentMonth
                          ? "text-white/25 cursor-default"
                          : isSelected
                          ? "bg-[#f2a272] text-[#1a2736] font-extrabold shadow-md cursor-pointer"
                          : "text-white/90 hover:bg-white/15 cursor-pointer"
                      )}
                    >
                      <span>{cell.day}</span>
                      {hasEvent && !isSelected && (
                        <span className="w-1 h-1 rounded-full bg-[#f2a272] absolute bottom-1" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Today's Agenda inside Calendar Card */}
            <div className="pt-4 border-t border-white/12 space-y-3">
              <div className="text-[11px] font-semibold text-white/60">
                المواعيد المجدولة — {selectedDay} ديسمبر
              </div>
              {scheduleItems.length === 0 ? (
                <div className="text-xs text-white/60 py-2">
                  لا توجد جلسات متابعة مسجلة بعد في قاعدة البيانات.
                </div>
              ) : (
                scheduleItems.map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <span className="text-[11px] font-bold text-[#f2a272] tabular-nums pt-0.5 shrink-0">
                      {item.time}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-white/60 truncate mt-0.5">
                        {item.sub}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 2. WARM BRAND-PEACH SAFEGUARDING ACTION CARD (EXACT REFERENCE ACCENT!) */}
          <div className="rounded-[24px] bg-gradient-to-br from-[#fde9d9] via-[#fbdac0] to-[#f6c59f] p-6 relative overflow-hidden shadow-[0_10px_24px_-10px_rgba(232,111,37,0.3)]">
            {/* Soft geometric accent cards in background like the reference */}
            <div className="pointer-events-none absolute -bottom-6 -left-6 w-28 h-24 rounded-2xl bg-white/40 rotate-12" />
            <div className="pointer-events-none absolute bottom-4 left-6 w-16 h-16 rounded-2xl bg-white/30 -rotate-6" />

            <div className="relative z-10 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#a64108] bg-white/60 px-3 py-1 rounded-full">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>وحدة الصون — Blue Data</span>
              </div>

              <h3 className="text-base font-extrabold text-[#1a2736] leading-snug">
                حماية الطفل أمانة، أبلغ بسرية تامة وفوراً
              </h3>

              <p className="text-xs text-[#4a372a] leading-relaxed">
                يُشفّر بلاغ الصون تلقائياً بخوارزمية AES-256-GCM عبر الخادم ولا
                يصل إلا لمسؤول الصون المعتمد (DSL).
              </p>

              <div className="pt-1">
                <button
                  onClick={() => openQuickReport(null)}
                  className="h-9 px-5 rounded-full bg-[#24384d] hover:bg-[#1a2736] text-white text-xs font-bold shadow-md transition-all cursor-pointer"
                >
                  إبلاغ صون فوري
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
