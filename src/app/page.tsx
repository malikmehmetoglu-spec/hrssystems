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
  const { isAuthenticated, activeSection } = useApp();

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
