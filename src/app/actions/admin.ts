"use server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getServerSession } from "@/lib/auth/session";
import { ROLE_META } from "@/data/mock-data";
import { AppUser, SystemDropdownsConfig, UserRole } from "@/types";

export async function createEmployeeAccountAction(params: {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  department: string;
  callerRole: string;
}) {
  const session = await getServerSession();
  const effectiveRole = session?.role || params.callerRole;

  if (effectiveRole !== "system_admin") {
    return {
      ok: false as const,
      error: "غير مصرح: إنشاء حسابات الموظفين محصور بمدير النظام (Super Admin).",
    };
  }

  const cleanName = params.fullName.trim();
  const cleanEmail = params.email.trim().toLowerCase();
  const initials = cleanName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  let uid = `usr-${Date.now()}`;
  const createdAt = new Date().toISOString().split("T")[0];

  const supabase = getSupabaseAdmin();
  if (supabase) {
    // 1. Create Supabase Auth user with app_metadata.role (never user_metadata for RBAC)
    const { data: authData } = await supabase.auth.admin.createUser({
      email: cleanEmail,
      password: params.password,
      email_confirm: true,
      app_metadata: { role: params.role },
    });

    const { data: profileRow, error } = await supabase
      .from("profiles")
      .insert({
        auth_user_id: authData?.user?.id || null,
        full_name: cleanName,
        email: cleanEmail,
        role: params.role,
        department: params.department.trim() || "مؤسسة حُرّاس الطفولة — سوريا",
        is_active: true,
        avatar_initials: initials || "حط",
      })
      .select("id")
      .single();

    if (!error && profileRow) {
      uid = profileRow.id as string;
      await supabase.from("audit_logs").insert({
        actor_id: session?.uid || "system_admin",
        actor_name: session?.fullName || "مدير النظام التقني",
        actor_role: "مدير النظام التقني",
        action: "ADMIN_USER_CREATE",
        target_id: uid,
        target_label: `إنشاء حساب موظف جديد: ${cleanName} (${ROLE_META[params.role].label})`,
      });
    }
  }

  const user: AppUser = {
    uid,
    fullName: cleanName,
    email: cleanEmail,
    role: params.role,
    roleLabel: ROLE_META[params.role].label,
    department: params.department.trim() || "مؤسسة حُرّاس الطفولة — سوريا",
    isActive: true,
    avatarInitials: initials || "حط",
    createdAt,
  };

  return { ok: true as const, user };
}

export async function updateEmployeeRoleAction(params: {
  uid: string;
  role: UserRole;
  callerRole: string;
}) {
  const session = await getServerSession();
  const effectiveRole = session?.role || params.callerRole;

  if (effectiveRole !== "system_admin") {
    return { ok: false as const, error: "غير مصرح بتعديل الأدوار." };
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data: profile } = await supabase
      .from("profiles")
      .update({ role: params.role })
      .eq("id", params.uid)
      .select("auth_user_id")
      .maybeSingle();

    if (profile?.auth_user_id) {
      await supabase.auth.admin.updateUserById(profile.auth_user_id, {
        app_metadata: { role: params.role },
      });
    }
  }

  return { ok: true as const };
}

export async function toggleEmployeeActiveAction(params: {
  uid: string;
  isActive: boolean;
  callerRole: string;
}) {
  const session = await getServerSession();
  const effectiveRole = session?.role || params.callerRole;

  if (effectiveRole !== "system_admin") {
    return { ok: false as const, error: "غير مصرح بتعديل حالة الحساب." };
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase
      .from("profiles")
      .update({ is_active: params.isActive })
      .eq("id", params.uid);
  }

  return { ok: true as const };
}

export async function saveDropdownConfigAction(params: {
  config: SystemDropdownsConfig;
  callerRole: string;
}) {
  const session = await getServerSession();
  const effectiveRole = session?.role || params.callerRole;

  if (effectiveRole !== "system_admin") {
    return { ok: false as const, error: "غير مصرح بتعديل القوائم المنسدلة." };
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("system_config").upsert({
      id: "dropdowns",
      governorates: params.config.governorates,
      incident_types: params.config.incidentTypes,
      care_plan_domains: params.config.carePlanDomains,
      attachment_categories: params.config.attachmentCategories,
      partner_organizations: params.config.partnerOrganizations,
      updated_at: new Date().toISOString(),
    });
  }

  return { ok: true as const };
}
