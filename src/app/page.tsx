"use client";

import React from "react";
import { useApp } from "@/context/AppContext";
import { LoginView } from "@/components/LoginView";
import { AppShell } from "@/components/AppShell";
import { DashboardHomeView } from "@/components/DashboardHomeView";
import { CasesListView } from "@/components/CasesListView";
import { CaseDetailView } from "@/components/CaseDetailView";
import { SafeguardingDashboardView } from "@/components/SafeguardingDashboardView";
import { MealDashboardView } from "@/components/MealDashboardView";
import { AdminPanelView } from "@/components/AdminPanelView";
import { QuickSafeguardingModal } from "@/components/QuickSafeguardingModal";

export default function HomePage() {
  const { isAuthenticated, authChecking, activeSection } = useApp();

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#f4f5f9] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border-3 border-[#e6f7fb] border-t-[#00a5c8] animate-spin mx-auto" />
          <p className="text-xs font-semibold text-[#526275]">
            جاري التحقق من جلسة المصادقة...
          </p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginView />;
  }

  return (
    <AppShell>
      {activeSection === "dashboard" && <DashboardHomeView />}
      {activeSection === "cases" && <CasesListView />}
      {activeSection === "case_detail" && <CaseDetailView />}
      {activeSection === "safeguarding" && <SafeguardingDashboardView />}
      {activeSection === "meal" && <MealDashboardView />}
      {activeSection === "admin" && <AdminPanelView />}
      <QuickSafeguardingModal />
    </AppShell>
  );
}
