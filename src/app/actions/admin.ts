"use server";

import { getAdminAuth, getAdminDb } from "@/lib/firebase/admin";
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

  const adminAuth = getAdminAuth();
  const adminDb = getAdminDb();

  if (adminAuth && adminDb) {
    const createdRecord = await adminAuth.createUser({
      email: cleanEmail,
      password: params.password,
      displayName: cleanName,
      disabled: false,
    });
    uid = createdRecord.uid;
    await adminAuth.setCustomUserClaims(uid, { role: params.role });

    await adminDb.collection("users").doc(uid).set({
      uid,
      fullName: cleanName,
      email: cleanEmail,
      role: params.role,
      department: params.department.trim(),
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    await adminDb.collection("audit_logs").add({
      actorId: session?.uid || "system_admin",
      actorName: session?.fullName || "مدير النظام التقني",
      actorRole: "مدير النظام التقني",
      action: "ADMIN_USER_CREATE",
      targetId: uid,
      targetLabel: `إنشاء حساب موظف جديد: ${cleanName} (${ROLE_META[params.role].label})`,
      timestamp: new Date().toISOString(),
    });
  }

  const user: AppUser = {
    uid,
    fullName: cleanName,
    email: cleanEmail,
    role: params.role,
    roleLabel: ROLE_META[params.role].label,
    department: params.department.trim() || "مؤسسة حُرّاس الطفولة — سوريا",
    isActive: true,
    avatarInitials: initials || "مط",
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

  const adminAuth = getAdminAuth();
  const adminDb = getAdminDb();

  if (adminAuth && adminDb) {
    await adminAuth.setCustomUserClaims(params.uid, { role: params.role });
    await adminDb.collection("users").doc(params.uid).update({
      role: params.role,
    });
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

  const adminAuth = getAdminAuth();
  const adminDb = getAdminDb();

  if (adminAuth && adminDb) {
    await adminAuth.updateUser(params.uid, { disabled: !params.isActive });
    await adminDb.collection("users").doc(params.uid).update({
      isActive: params.isActive,
    });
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

  const adminDb = getAdminDb();
  if (adminDb) {
    await adminDb
      .collection("system_config")
      .doc("dropdowns")
      .set(
        {
          ...params.config,
          updatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
  }

  return { ok: true as const };
}
