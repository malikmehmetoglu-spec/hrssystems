"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Lock,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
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
    visibleBeneficiaries,
    commandPaletteOpen,
    setCommandPaletteOpen,
    isOfflineMode,
    setIsOfflineMode,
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

  const navItems: {
    id: ActiveSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
    count?: number;
    accent: "cyan" | "orange" | "lime" | "slate";
  }[] = [
    {
      id: "cases",
      label: "إدارة الحالات",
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
      label: "المراقبة والتقييم",
      icon: BarChart3,
      visible: canAccessMeal,
      accent: "lime",
    },
    {
      id: "admin",
      label: "الصلاحيات والنظام",
      icon: Settings,
      visible: canAccessAdmin,
      accent: "slate",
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
    activeSection === "cases"
      ? "إدارة الحالات"
      : activeSection === "case_detail"
      ? "ملف المستفيد الموحّد"
      : activeSection === "safeguarding"
      ? "إدارة الصون وحماية الطفل"
      : activeSection === "meal"
      ? "المراقبة والتقييم (MEAL)"
      : "حوكمة الصلاحيات والنظام";

  return (
    <div className="min-h-screen flex bg-[#eaf0f6] text-[#0f2532]">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0e3140]/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* LIGHT TINTED BRAND NAVIGATION SIDEBAR (CRISP CONTRAST, ZERO DARKNESS) */}
      <aside
        className={cn(
          "top-0 right-0 z-50 h-screen w-[256px] bg-gradient-to-b from-[#e3f0f7] via-[#eaf3f8] to-[#e4eef5] text-[#0f2532] border-l border-[#c8d8e6] flex-col shrink-0",
          mobileMenuOpen ? "fixed flex shadow-2xl" : "hidden lg:sticky lg:flex"
        )}
      >
        {/* Crisp Logo Header */}
        <div className="p-4 pb-3 flex items-center justify-between gap-2">
          <button
            onClick={() => setActiveSection(canAccessCases ? "cases" : activeSection)}
            className="flex-1 bg-white rounded-xl px-3.5 py-2.5 border border-[#d2e0ec] shadow-2xs flex items-center justify-center cursor-pointer hover:border-[#009ec0]/50 transition-colors"
          >
            <Image
              src="/logo.png"
              alt="حُرّاس الطفولة"
              width={150}
              height={48}
              className="h-9 w-auto object-contain"
              priority
            />
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-2 rounded-lg text-[#3b5263] hover:bg-white/70"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tri-color brand micro-divider */}
        <div className="mx-4 h-[2.5px] flex rounded-full overflow-hidden">
          <span className="w-1/2 bg-[#009ec0]" />
          <span className="w-1/4 bg-[#84b328]" />
          <span className="w-1/4 bg-[#e86f25]" />
        </div>

        {/* Search Trigger inside Light Rail */}
        <div className="px-4 pt-4 pb-3">
          <button
            onClick={() => setCommandPaletteOpen(true)}
            className="w-full h-9 px-3 rounded-xl bg-white hover:border-[#009ec0] border border-[#cbd9e6] text-xs text-[#647b8c] flex items-center justify-between shadow-2xs transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-[#009ec0]" />
              <span>بحث سريع...</span>
            </span>
            <span className="text-[10px] font-bold text-[#3b5263] bg-[#f2f6fa] border border-[#dce6ef] px-1.5 py-0.5 rounded">
              ⌘K
            </span>
          </button>
        </div>

        {/* Primary Navigation */}
        <nav className="flex-1 px-3 space-y-6 overflow-y-auto py-2">
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-bold text-[#5a7386]">
              الوحدات الرئيسية
            </div>
            {navItems
              .filter((item) => item.visible)
              .map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                const activeBg =
                  item.accent === "orange"
                    ? "bg-[#e86f25] text-white shadow-[0_3px_10px_rgba(232,111,37,0.3)]"
                    : item.accent === "lime"
                    ? "bg-[#84b328] text-white shadow-[0_3px_10px_rgba(132,179,40,0.3)]"
                    : "bg-[#009ec0] text-white shadow-[0_3px_10px_rgba(0,158,192,0.3)]";

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={cn(
                      "w-full h-10 px-3 rounded-xl flex items-center justify-between text-[13px] transition-all cursor-pointer",
                      isActive
                        ? cn(activeBg, "font-bold")
                        : "text-[#223b4d] font-semibold hover:bg-white/80 hover:text-[#0f2532]"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={cn(
                          "w-4 h-4 shrink-0",
                          isActive ? "text-white" : "text-[#007a99]"
                        )}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.count !== undefined && (
                      <span
                        className={cn(
                          "text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums",
                          isActive
                            ? "bg-white/25 text-white"
                            : item.accent === "orange"
                            ? "bg-[#fdeee3] text-[#b44808]"
                            : "bg-white text-[#3b5263] border border-[#d2e0ec]"
                        )}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>

          {/* Pinned Open Child Files */}
          {pinnedBeneficiaries.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 pb-1 text-[11px] font-bold text-[#5a7386]">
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
                      "group w-full h-9 px-3 rounded-xl flex items-center justify-between gap-2 text-xs transition-all",
                      isCurrent
                        ? "bg-white text-[#0f2532] font-bold border border-[#b6e3f0] shadow-2xs"
                        : "text-[#3b5263] font-medium hover:bg-white/75 hover:text-[#0f2532]"
                    )}
                  >
                    <button
                      onClick={() => {
                        openBeneficiary(ben.id);
                        setMobileMenuOpen(false);
                      }}
                      className="flex items-center gap-2 min-w-0 flex-1 text-right cursor-pointer"
                    >
                      <span
                        className={cn(
                          "w-2 h-2 rounded-full shrink-0",
                          ben.riskLevel === "high"
                            ? "bg-[#e86f25]"
                            : ben.riskLevel === "medium"
                            ? "bg-amber-500"
                            : "bg-[#84b328]"
                        )}
                      />
                      <span className="truncate">{ben.fullName}</span>
                    </button>
                    <button
                      onClick={() => closeBeneficiaryTab(ben.id)}
                      className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-[#dce6ef] text-[#647b8c] transition-opacity cursor-pointer"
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

        {/* Bottom Status & Role Switcher Card (Light) */}
        <div className="p-3 space-y-2 border-t border-[#c8d8e6] bg-[#dceaf3]/60">
          <button
            onClick={() => setIsOfflineMode(!isOfflineMode)}
            className="w-full px-3 py-2 rounded-xl flex items-center justify-between text-[11px] font-semibold text-[#223b4d] hover:bg-white/80 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {isOfflineMode ? (
                <WifiOff className="w-3.5 h-3.5 text-amber-600" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-[#84b328] ring-4 ring-[#84b328]/20" />
              )}
              <span>
                {isOfflineMode ? "وضع ميداني (Offline)" : "متصل • تشفير AES-256"}
              </span>
            </span>
            <ShieldCheck className="w-3.5 h-3.5 text-[#009ec0]" />
          </button>

          <div className="relative">
            <button
              onClick={() => setRoleMenuOpen((o) => !o)}
              className="w-full p-2.5 rounded-xl bg-white hover:border-[#009ec0] border border-[#cbd9e6] shadow-2xs flex items-center justify-between gap-2 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#009ec0] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                  {currentUser.avatarInitials}
                </div>
                <div className="min-w-0 text-right">
                  <div className="text-xs font-bold text-[#0f2532] truncate">
                    {currentUser.fullName}
                  </div>
                  <div className="text-[11px] text-[#006e88] font-semibold truncate">
                    {currentUser.roleLabel}
                  </div>
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#647b8c] shrink-0" />
            </button>

            {roleMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setRoleMenuOpen(false)}
                />
                <div className="absolute bottom-full right-0 mb-2 w-72 bg-white text-[#0f2532] rounded-2xl border border-[#cbd7e3] shadow-2xl z-50 overflow-hidden">
                  <div className="px-4 py-3 bg-[#f2f6fa] border-b border-[#dde6ef] flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0f2532]">
                      تبديل الدور الوظيفي (RBAC)
                    </span>
                    <Lock className="w-3.5 h-3.5 text-[#009ec0]" />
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
                            "w-full text-right px-3 py-2 rounded-xl transition-colors cursor-pointer",
                            active
                              ? "bg-[#e4f7fc] text-[#006e88]"
                              : "hover:bg-[#f2f6fa] text-[#0f2532]"
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold">
                              {u.roleLabel}
                            </span>
                            <span className="text-[11px] text-[#647b8c]">
                              {u.fullName}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="p-2 border-t border-[#dde6ef] bg-[#f8fafc]">
                    <button
                      onClick={() => {
                        setRoleMenuOpen(false);
                        logout();
                      }}
                      className="w-full py-2 px-3 rounded-xl text-xs font-bold text-[#3b5263] hover:bg-[#e4ecf3] flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>شاشة تسجيل الدخول</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT SHELL (CRISP WHITE TOPBAR OVER COOL MIST CANVAS) */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 px-5 lg:px-8 bg-white border-b border-[#d3dfe9] shadow-[0_1px_3px_rgba(14,49,64,0.04)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#f2f6fa] border border-[#d3dfe9] text-[#0f2532]"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <h1 className="text-base font-bold text-[#0f2532] truncate">
                {pageTitle}
              </h1>
              <span className="hidden sm:inline-block text-[#cbd7e3]">|</span>
              <span className="hidden sm:inline-block text-xs font-medium text-[#647b8c] truncate">
                {currentUser.department}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#e4f7fc] text-[#006e88] text-xs font-bold border border-[#b6e3f0]">
              {currentUser.roleLabel}
            </span>

            {isOfflineMode && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold">
                <WifiOff className="w-3.5 h-3.5" />
                وضع غير متصل
              </span>
            )}

            <button
              onClick={() => openQuickReport(null)}
              className="h-9 px-4 rounded-xl bg-[#e86f25] hover:bg-[#d25c14] text-white text-xs font-bold shadow-[0_3px_10px_rgba(232,111,37,0.35)] flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>إبلاغ صون سريع</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-5 py-6 lg:px-8 lg:py-7 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Omni-Search Command Palette */}
      {commandPaletteOpen && (
        <div className="fixed inset-0 z-50 bg-[#0e3140]/45 backdrop-blur-[2px] flex items-start justify-center pt-24 p-4">
          <div className="bg-white rounded-2xl border border-[#cbd7e3] shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[#dde6ef] flex items-center gap-3 bg-[#f2f6fa]">
              <Search className="w-4 h-4 text-[#009ec0]" />
              <input
                autoFocus
                value={omniQuery}
                onChange={(e) => setOmniQuery(e.target.value)}
                placeholder="ابحث باسم الطفل، رمز الملف، أو الرقم الوطني..."
                className="flex-1 text-sm text-[#0f2532] bg-transparent focus:outline-none"
              />
              <button
                onClick={() => setCommandPaletteOpen(false)}
                className="text-[11px] font-bold px-2 py-0.5 rounded bg-white border border-[#cbd7e3] text-[#647b8c] cursor-pointer"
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
                    className="w-full text-right px-3 py-2.5 rounded-xl hover:bg-[#e4f7fc] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <div>
                      <span className="text-sm font-bold text-[#0f2532]">
                        {b.fullName}
                      </span>
                      <span className="text-xs text-[#647b8c] mr-2">
                        {b.location.governorate}
                      </span>
                    </div>
                    <span dir="ltr" className="text-xs font-bold text-[#006e88] tabular-nums">
                      {b.caseCode}
                    </span>
                  </button>
                ))}

              <div className="pt-2 mt-1 border-t border-[#dde6ef]">
                <button
                  onClick={() => {
                    setCommandPaletteOpen(false);
                    openQuickReport(null);
                  }}
                  className="w-full text-right px-3 py-2.5 rounded-xl hover:bg-[#fdeee3] text-xs font-bold text-[#b44808] flex items-center gap-2 cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4 text-[#e86f25]" />
                  <span>فتح نموذج الإبلاغ السريع عن واقعة صون</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* High-Contrast Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 left-6 z-50 max-w-md bg-[#0e3140] text-white px-4 py-3 rounded-xl shadow-2xl border border-white/15 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-[#9bc53d] shrink-0" />
          <span className="text-xs font-semibold leading-relaxed">
            {toastMessage}
          </span>
        </div>
      )}
    </div>
  );
}
