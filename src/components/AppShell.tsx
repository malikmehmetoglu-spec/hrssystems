"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldAlert,
  WifiOff,
  X,
} from "lucide-react";
import { ActiveSection, useApp } from "@/context/AppContext";
import { MOCK_USERS } from "@/data/mock-data";
import { UserRole } from "@/types";
import { cn } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    currentUser,
    switchRole,
    logout,
    activeSection,
    setActiveSection,
    selectedBeneficiaryId,
    openCaseTabIds,
    openBeneficiary,
    closeBeneficiaryTab,
    openQuickReport,
    incidents,
    urgentAlerts,
    visibleBeneficiaries,
    commandPaletteOpen,
    setCommandPaletteOpen,
    isOfflineMode,
    setIsOfflineMode,
    dbStatus,
    toastMessage,
  } = useApp();

  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [omniQuery, setOmniQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      }
      if (e.key === "Escape") {
        setCommandPaletteOpen(false);
        setRoleMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const unreadIncidents = incidents.filter((i) => i.status === "new").length;
  const activeAlertsCount = urgentAlerts.filter((a) => !a.acknowledged).length;

  const canAccessCases =
    currentUser.role === "case_worker" ||
    currentUser.role === "case_supervisor" ||
    currentUser.role === "safeguarding_lead";
  const canAccessSafeguarding = currentUser.role === "safeguarding_lead";
  const canAccessMeal =
    currentUser.role === "meal_officer" ||
    currentUser.role === "case_supervisor" ||
    currentUser.role === "safeguarding_lead";
  const canAccessAdmin = currentUser.role === "system_admin";

  const mainMenuItems: {
    id: ActiveSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
    count?: number;
    accent: "orange" | "cyan" | "lime" | "navy";
  }[] = [
    {
      id: "dashboard",
      label: "لوحة التحكم",
      icon: LayoutGrid,
      visible: true,
      accent: "orange",
    },
    {
      id: "cases",
      label: "ملفات الحالات",
      icon: Briefcase,
      visible: canAccessCases,
      count: visibleBeneficiaries.length,
      accent: "cyan",
    },
    {
      id: "safeguarding",
      label: "إدارة الصون (DSL)",
      icon: ShieldAlert,
      visible: canAccessSafeguarding,
      count: unreadIncidents > 0 ? unreadIncidents : undefined,
      accent: "orange",
    },
    {
      id: "meal",
      label: "التقارير وMEAL",
      icon: BarChart3,
      visible: canAccessMeal,
      accent: "lime",
    },
    {
      id: "admin",
      label: "إدارة النظام",
      icon: Settings,
      visible: canAccessAdmin,
      accent: "navy",
    },
  ];

  const pinnedBeneficiaries = useMemo(() => {
    if (!canAccessCases) return [];
    return openCaseTabIds
      .map((id) => visibleBeneficiaries.find((b) => b.id === id))
      .filter((b): b is NonNullable<typeof b> => Boolean(b));
  }, [canAccessCases, openCaseTabIds, visibleBeneficiaries]);

  const omniResults = useMemo(() => {
    if (!canAccessCases) return [];
    const q = omniQuery.trim().toLowerCase();
    if (!q) return visibleBeneficiaries.slice(0, 5);
    return visibleBeneficiaries.filter(
      (b) =>
        b.fullName.includes(omniQuery.trim()) ||
        b.caseCode.toLowerCase().includes(q) ||
        (b.nationalId && b.nationalId.includes(q)) ||
        b.location.governorate.includes(omniQuery.trim())
    );
  }, [canAccessCases, omniQuery, visibleBeneficiaries]);

  const pageTitle =
    activeSection === "dashboard"
      ? "لوحة التحكم"
      : activeSection === "cases"
      ? "ملفات الحالات"
      : activeSection === "case_detail"
      ? "ملف المستفيد"
      : activeSection === "safeguarding"
      ? "إدارة الصون"
      : activeSection === "meal"
      ? "المراقبة والتقييم"
      : "إدارة النظام والصلاحيات";

  return (
    <div className="min-h-screen flex bg-[#f4f5f9] text-[#1a2736]">
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#1a2736]/30 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* CLEAN PURE-WHITE SIDEBAR (REFERENCE-MATCHED SOFT AESTHETIC) */}
      <aside
        className={cn(
          "top-0 right-0 z-50 h-screen w-[248px] bg-white border-l border-[#edf0f5] flex-col shrink-0",
          mobileMenuOpen ? "fixed flex shadow-2xl" : "hidden lg:sticky lg:flex"
        )}
      >
        {/* Logo Area */}
        <div className="h-[72px] px-5 flex items-center justify-between border-b border-[#f3f5f9]">
          <button
            onClick={() => setActiveSection("dashboard")}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <Image
              src="/logo.png"
              alt="حُرّاس الطفولة"
              width={142}
              height={46}
              className="h-10 w-auto object-contain"
              priority
            />
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-[#8a97a8] hover:bg-[#f4f5f9]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 px-4 py-5 space-y-6 overflow-y-auto">
          <div className="space-y-1">
            <div className="px-3 pb-2 text-[11px] font-semibold text-[#9aa6b5]">
              القائمة الرئيسية
            </div>
            {mainMenuItems
              .filter((item) => item.visible)
              .map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                const activeClasses =
                  item.accent === "orange"
                    ? "bg-[#fef2ea] text-[#c85310] font-semibold"
                    : item.accent === "lime"
                    ? "bg-[#f0f8e2] text-[#4f7212] font-semibold"
                    : "bg-[#e6f7fb] text-[#007591] font-semibold";

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={cn(
                      "w-full h-11 px-3.5 rounded-xl flex items-center justify-between text-[13px] transition-all cursor-pointer",
                      isActive
                        ? activeClasses
                        : "text-[#526275] font-medium hover:bg-[#f7f8fc] hover:text-[#1a2736]"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-[18px] h-[18px] shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span
                        className={cn(
                          "text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums",
                          isActive
                            ? "bg-white/80"
                            : item.accent === "orange"
                            ? "bg-[#fef2ea] text-[#c85310]"
                            : "bg-[#f4f5f9] text-[#526275]"
                        )}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>

          {/* Pinned Open Child Records */}
          {pinnedBeneficiaries.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 pb-1.5 text-[11px] font-semibold text-[#9aa6b5]">
                الملفات المفتوحة
              </div>
              {pinnedBeneficiaries.map((ben) => {
                const isCurrent =
                  activeSection === "case_detail" &&
                  selectedBeneficiaryId === ben.id;
                return (
                  <div
                    key={ben.id}
                    className={cn(
                      "group w-full h-10 px-3.5 rounded-xl flex items-center justify-between gap-2 text-xs transition-all",
                      isCurrent
                        ? "bg-[#e6f7fb] text-[#007591] font-semibold"
                        : "text-[#526275] hover:bg-[#f7f8fc] hover:text-[#1a2736]"
                    )}
                  >
                    <button
                      onClick={() => {
                        openBeneficiary(ben.id);
                        setMobileMenuOpen(false);
                      }}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-right cursor-pointer"
                    >
                      <span
                        className={cn(
                          "w-2 h-2 rounded-full shrink-0",
                          ben.riskLevel === "high"
                            ? "bg-[#e86f25]"
                            : ben.riskLevel === "medium"
                            ? "bg-amber-400"
                            : "bg-[#88b82e]"
                        )}
                      />
                      <span className="truncate">{ben.fullName}</span>
                    </button>
                    <button
                      onClick={() => closeBeneficiaryTab(ben.id)}
                      className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-black/5 text-[#8a97a8] transition-opacity cursor-pointer"
                      title="إغلاق"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </nav>

        {/* Bottom Utility Links + Signature Offline Pill (Reference-Matched) */}
        <div className="p-4 border-t border-[#f3f5f9] space-y-2">
          <button
            onClick={logout}
            className="w-full h-9 px-3 rounded-xl text-xs font-medium text-[#526275] hover:bg-[#fef2ea] hover:text-[#c85310] flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>

          <button
            onClick={() => setIsOfflineMode(!isOfflineMode)}
            className={cn(
              "w-full h-9 px-3.5 rounded-full flex items-center justify-center gap-2 text-[11px] font-semibold transition-colors cursor-pointer",
              isOfflineMode
                ? "bg-amber-50 text-amber-800"
                : "bg-[#f0f8e2] text-[#4f7212]"
            )}
          >
            {isOfflineMode ? (
              <>
                <WifiOff className="w-3.5 h-3.5 text-amber-600" />
                <span>العمل دون اتصال نشط</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-[#88b82e]" />
                <span>
                  {dbStatus === "connected"
                    ? "متصل بـ Supabase"
                    : dbStatus === "needs_schema"
                    ? "بانتظار تنفيذ schema.sql"
                    : "المزامنة الميدانية مفعّلة"}
                </span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* MAIN COLUMN */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* CLEAN WHITE TOP BAR WITH ROUNDED SEARCH & USER PROFILE */}
        <header className="sticky top-0 z-30 h-[72px] px-5 lg:px-8 bg-white/95 backdrop-blur-md border-b border-[#edf0f5] flex items-center justify-between gap-4">
          {/* Right: Menu + Page Title + Rounded Pill Search */}
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#f4f5f9] text-[#526275]"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span className="text-base font-bold text-[#1a2736] whitespace-nowrap">
              {pageTitle}
            </span>

            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="hidden sm:flex items-center justify-between w-full max-w-xs h-10 px-4 rounded-full bg-[#f4f5f9] hover:bg-[#eceef5] text-xs text-[#8a97a8] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-4 h-4 text-[#8a97a8] shrink-0" />
                <span className="truncate">بحث سريع في الحالات...</span>
              </span>
              <span className="text-[10px] font-semibold text-[#8a97a8]">
                ⌘K
              </span>
            </button>
          </div>

          {/* Left: Quick Safeguarding Icon + Notification Bell + Avatar Role Switcher */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => openQuickReport(null)}
              title="إبلاغ سريع عن واقعة صون"
              className="h-9 px-3.5 rounded-full bg-[#fef2ea] hover:bg-[#e86f25] text-[#c85310] hover:text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">إبلاغ صون</span>
            </button>

            <button
              onClick={() =>
                canAccessSafeguarding
                  ? setActiveSection("safeguarding")
                  : openQuickReport(null)
              }
              title="التنبيهات"
              className="relative w-9 h-9 rounded-full bg-[#f4f5f9] hover:bg-[#e9ecf4] text-[#526275] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {canAccessSafeguarding && activeAlertsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#e86f25] ring-2 ring-white" />
              )}
            </button>

            {/* User Profile + RBAC Role Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setRoleMenuOpen((o) => !o)}
                className="flex items-center gap-2.5 pr-1 pl-2 py-1 rounded-full hover:bg-[#f4f5f9] transition-colors cursor-pointer"
              >
                <div className="w-9 h-9 rounded-full bg-[#24384d] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {currentUser.avatarInitials}
                </div>
                <div className="hidden md:block text-right">
                  <div className="text-xs font-bold text-[#1a2736] leading-tight">
                    {currentUser.fullName}
                  </div>
                  <div className="text-[11px] text-[#8a97a8] leading-tight">
                    {currentUser.roleLabel}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#8a97a8]" />
              </button>

              {roleMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setRoleMenuOpen(false)}
                  />
                  <div className="absolute left-0 mt-2 w-72 bg-white rounded-2xl border border-[#edf0f5] shadow-2xl z-50 overflow-hidden">
                    <div className="px-4 py-3 bg-[#f7f8fc] border-b border-[#edf0f5] flex items-center justify-between">
                      <span className="text-xs font-bold text-[#1a2736]">
                        تبديل الدور الوظيفي (RBAC)
                      </span>
                      <Lock className="w-3.5 h-3.5 text-[#00a5c8]" />
                    </div>
                    <div className="p-1.5 space-y-0.5">
                      {MOCK_USERS.map((u) => {
                        const active = u.role === currentUser.role;
                        return (
                          <button
                            key={u.uid}
                            onClick={() => {
                              switchRole(u.role as UserRole);
                              setRoleMenuOpen(false);
                            }}
                            className={cn(
                              "w-full text-right px-3 py-2.5 rounded-xl transition-colors cursor-pointer",
                              active
                                ? "bg-[#e6f7fb] text-[#007591]"
                                : "hover:bg-[#f4f5f9] text-[#1a2736]"
                            )}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold">
                                {u.roleLabel}
                              </span>
                              <span className="text-[11px] text-[#8a97a8]">
                                {u.fullName}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Main Bento Canvas */}
        <main className="flex-1 px-5 py-6 lg:px-8 lg:py-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Omni-Search Command Palette */}
      {commandPaletteOpen && (
        <div className="fixed inset-0 z-50 bg-[#1a2736]/30 backdrop-blur-[3px] flex items-start justify-center pt-24 p-4">
          <div className="bg-white rounded-2xl border border-[#edf0f5] shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[#edf0f5] flex items-center gap-3">
              <Search className="w-4 h-4 text-[#00a5c8]" />
              <input
                autoFocus
                value={omniQuery}
                onChange={(e) => setOmniQuery(e.target.value)}
                placeholder="ابحث باسم الطفل، رمز الملف، أو الرقم الوطني..."
                className="flex-1 text-sm text-[#1a2736] focus:outline-none"
              />
              <button
                onClick={() => setCommandPaletteOpen(false)}
                className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#f4f5f9] text-[#8a97a8] cursor-pointer"
              >
                ESC
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {canAccessCases &&
                omniResults.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => {
                      openBeneficiary(b.id);
                      setCommandPaletteOpen(false);
                      setOmniQuery("");
                    }}
                    className="w-full text-right px-3.5 py-2.5 rounded-xl hover:bg-[#e6f7fb] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <div>
                      <span className="text-sm font-semibold text-[#1a2736]">
                        {b.fullName}
                      </span>
                      <span className="text-xs text-[#8a97a8] mr-2">
                        {b.location.governorate}
                      </span>
                    </div>
                    <span dir="ltr" className="text-xs font-bold text-[#007591] tabular-nums">
                      {b.caseCode}
                    </span>
                  </button>
                ))}
              <div className="pt-2 mt-1 border-t border-[#edf0f5]">
                <button
                  onClick={() => {
                    setCommandPaletteOpen(false);
                    openQuickReport(null);
                  }}
                  className="w-full text-right px-3.5 py-2.5 rounded-xl hover:bg-[#fef2ea] text-xs font-bold text-[#c85310] flex items-center gap-2 cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4 text-[#e86f25]" />
                  <span>فتح نموذج الإبلاغ السريع عن واقعة صون</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clean Floating Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 left-6 z-50 max-w-md bg-[#24384d] text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-[#9bc53d] shrink-0" />
          <span className="text-xs font-medium leading-relaxed">
            {toastMessage}
          </span>
        </div>
      )}
    </div>
  );
}
