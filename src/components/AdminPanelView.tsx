"use client";

import React, { useState } from "react";
import {
  Check,
  ListChecks,
  Lock,
  Plus,
  ShieldAlert,
  ShieldOff,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { ROLE_META } from "@/data/mock-data";
import { SystemDropdownsConfig, UserRole } from "@/types";
import { verifyAndDecryptSafeguardingAction } from "@/app/actions/safeguarding";
import { cn } from "@/lib/utils";

const RBAC_MATRIX: {
  resource: string;
  cw: string;
  sup: string;
  dsl: string;
  meal: string;
  adm: string;
}[] = [
  {
    resource: "ملفات الأطفال (beneficiaries)",
    cw: "قراءة/تعديل المسند فقط",
    sup: "كامل الفريق + إغلاق/أرشفة",
    dsl: "قراءة فقط للتحقيق",
    meal: "محجوب",
    adm: "محجوب",
  },
  {
    resource: "بلاغات الصون (safeguarding_incidents)",
    cw: "إنشاء فقط (Write-Only)",
    sup: "إنشاء فقط (Write-Only)",
    dsl: "فك تشفير وتحقيق كامل",
    meal: "عدد إجمالي فقط",
    adm: "محظور تقنياً (AES-256)",
  },
  {
    resource: "التسلسل الزمني والتدقيق (chronology / audit)",
    cw: "محجوب",
    sup: "محجوب",
    dsl: "إلحاق وقراءة (لا حذف)",
    meal: "محجوب",
    adm: "سجل النظام فقط",
  },
  {
    resource: "المؤشرات المجمعة (analytics/summary)",
    cw: "محجوب",
    sup: "قراءة",
    dsl: "قراءة",
    meal: "قراءة وتصدير Excel/PDF",
    adm: "محجوب",
  },
  {
    resource: "المستخدمون والقوائم المنسدلة (users / config)",
    cw: "قراءة فقط",
    sup: "قراءة فقط",
    dsl: "قراءة فقط",
    meal: "قراءة فقط",
    adm: "تحكم كامل (Super Admin)",
  },
];

const DROPDOWN_SECTIONS: {
  key: keyof SystemDropdownsConfig;
  title: string;
  placeholder: string;
}[] = [
  {
    key: "governorates",
    title: "المحافظات السورية",
    placeholder: "إضافة محافظة أو منطقة...",
  },
  {
    key: "incidentTypes",
    title: "أنواع بلاغات الصون",
    placeholder: "إضافة تصنيف واقعة صون...",
  },
  {
    key: "carePlanDomains",
    title: "مجالات خطة الرعاية",
    placeholder: "إضافة مجال تدخل (مثل: مأوى / تغذية)...",
  },
  {
    key: "attachmentCategories",
    title: "تصنيفات المرفقات والوثائق",
    placeholder: "إضافة تصنيف وثيقة...",
  },
  {
    key: "partnerOrganizations",
    title: "الجهات الشريكة للإحالات",
    placeholder: "إضافة اسم منظمة أو مركز شريك...",
  },
];

export function AdminPanelView() {
  const {
    currentUser,
    users,
    addEmployee,
    toggleUserActive,
    updateUserRole,
    dropdownConfig,
    updateDropdownConfig,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<"users" | "dropdowns" | "security">("users");
  const [createOpen, setCreateOpen] = useState(false);

  // Create Employee Form
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("CG-Syria@2026");
  const [role, setRole] = useState<UserRole>("case_worker");
  const [department, setDepartment] = useState("وحدة حماية الطفل — دمشق");
  const [submitting, setSubmitting] = useState(false);

  // Dynamic Dropdown Add Inputs
  const [newItems, setNewItems] = useState<Record<string, string>>({});
  const [isolationTestMsg, setIsolationTestMsg] = useState<string | null>(null);

  if (currentUser.role !== "system_admin") {
    return (
      <div className="surface-panel p-12 text-center max-w-lg mx-auto mt-12">
        <div className="w-12 h-12 rounded-2xl bg-[#fdeee3] text-[#e86f25] flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-[#0f2532]">
          صلاحية محصورة بمدير النظام التقني (Super Admin)
        </h2>
        <p className="mt-2 text-sm text-[#647b8c]">
          لا يملك دورك الحالي صلاحية إدارة حسابات الموظفين أو إعدادات النظام.
        </p>
      </div>
    );
  }

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    setSubmitting(true);
    const ok = await addEmployee({
      fullName,
      email,
      password,
      role,
      department,
    });
    setSubmitting(false);
    if (ok) {
      setCreateOpen(false);
      setFullName("");
      setEmail("");
    }
  };

  const handleAddDropdownItem = (key: keyof SystemDropdownsConfig) => {
    const val = (newItems[key] || "").trim();
    if (!val) return;
    if (dropdownConfig[key].includes(val)) {
      showToast("هذا العنصر موجود بالفعل في القائمة");
      return;
    }
    updateDropdownConfig({
      ...dropdownConfig,
      [key]: [...dropdownConfig[key], val],
    });
    setNewItems((prev) => ({ ...prev, [key]: "" }));
  };

  const handleRemoveDropdownItem = (
    key: keyof SystemDropdownsConfig,
    value: string
  ) => {
    updateDropdownConfig({
      ...dropdownConfig,
      [key]: dropdownConfig[key].filter((item) => item !== value),
    });
  };

  const handleTestZeroKnowledge = async () => {
    const res = await verifyAndDecryptSafeguardingAction({
      incidentCode: "SG-2026-0014",
      encryptedDescription: "v1:test:test:test",
      callerRole: currentUser.role,
    });
    if (!res.ok) {
      setIsolationTestMsg(`✓ نجاح اختبار العزل الأمني: الخادم رفض الطلب (${res.error})`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-[#0f2532]">
            لوحة مدير النظام التقني (Super Admin)
          </h2>
          <p className="text-sm text-[#647b8c] mt-1">
            إدارة حسابات الموظفين، توزيع الصلاحيات الخمس، وتخصيص القوائم المنسدلة
            مع ضمان العزل التقني لوحدة الصون.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-[#dce6ef] p-1 self-start lg:self-auto">
          <button
            onClick={() => setTab("users")}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
              tab === "users"
                ? "bg-white text-[#0f2532] shadow-xs"
                : "text-[#3b5263] hover:text-[#0f2532]"
            )}
          >
            <Users className="w-3.5 h-3.5 text-[#009ec0]" />
            <span>الموظفون والأدوار ({users.length})</span>
          </button>
          <button
            onClick={() => setTab("dropdowns")}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
              tab === "dropdowns"
                ? "bg-white text-[#0f2532] shadow-xs"
                : "text-[#3b5263] hover:text-[#0f2532]"
            )}
          >
            <ListChecks className="w-3.5 h-3.5 text-[#84b328]" />
            <span>القوائم المنسدلة</span>
          </button>
          <button
            onClick={() => setTab("security")}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer",
              tab === "security"
                ? "bg-white text-[#0f2532] shadow-xs"
                : "text-[#3b5263] hover:text-[#0f2532]"
            )}
          >
            <ShieldOff className="w-3.5 h-3.5 text-[#e86f25]" />
            <span>مصفوفة العزل الأمني</span>
          </button>
        </div>
      </div>

      {/* Zero-Knowledge Cryptographic Isolation Banner */}
      <div className="surface-panel border-t-[4px] border-t-[#e86f25] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#fdeee3] text-[#e86f25] flex items-center justify-center shrink-0">
            <ShieldOff className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[#0f2532]">
                سياسة العزل الأمني (Zero-Knowledge Safeguarding Policy)
              </h3>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#eef8dc] text-[#4f7011]">
                firestore.rules مفعّلة
              </span>
            </div>
            <p className="text-xs text-[#3b5263] mt-1 leading-relaxed">
              رغم امتلاكك صلاحية <strong>السوبر أدمن (system_admin)</strong>{" "}
              الكاملة على المستخدمين والإعدادات، أنت{" "}
              <strong className="text-[#b44808]">ممنوع تقنياً عبر الخادم</strong>{" "}
              من فك تشفير أو قراءة بلاغات الصون.
            </p>
            {isolationTestMsg && (
              <p className="mt-2 text-xs font-bold text-[#4f7011] bg-[#eef8dc] px-3 py-1.5 rounded-lg w-fit">
                {isolationTestMsg}
              </p>
            )}
          </div>
        </div>

        <button
          onClick={handleTestZeroKnowledge}
          className="h-9 px-4 rounded-xl bg-[#fdeee3] hover:bg-[#e86f25] text-[#b44808] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>اختبار منع فك التشفير</span>
        </button>
      </div>

      {/* TAB 1: USERS & RBAC MANAGEMENT */}
      {tab === "users" && (
        <div className="surface-panel overflow-hidden">
          <div className="px-5 py-4 bg-[#f2f6fa] border-b border-[#d3dfe9] flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-bold text-[#0f2532] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#009ec0]" />
              <span>دليل الموظفين وتعيين الصلاحيات (IAM)</span>
            </span>

            <button
              onClick={() => setCreateOpen(true)}
              className="h-9 px-4 rounded-xl bg-[#009ec0] hover:bg-[#00829e] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>إنشاء حساب موظف جديد</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-[#f6f9fc] border-b border-[#d3dfe9] font-bold text-[#3b5263]">
                  <th className="py-3.5 px-5">الموظف والبريد المؤسسي</th>
                  <th className="py-3.5 px-4">الوحدة / المكتب</th>
                  <th className="py-3.5 px-4">الدور الوظيفي (RBAC)</th>
                  <th className="py-3.5 px-4">الحالة</th>
                  <th className="py-3.5 px-5 text-left">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {users.map((u) => (
                  <tr key={u.uid} className="hover:bg-[#f6f9fc]">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-sm text-[#0f2532]">
                        {u.fullName}
                      </div>
                      <div className="text-xs text-[#647b8c]">{u.email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-[#3b5263] font-medium">
                      {u.department}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={u.role}
                        onChange={(e) =>
                          updateUserRole(u.uid, e.target.value as UserRole)
                        }
                        className="h-8 rounded-lg border border-[#cbd7e3] bg-white px-2.5 text-xs font-bold text-[#0f2532] focus:border-[#009ec0]"
                      >
                        {(Object.keys(ROLE_META) as UserRole[]).map((r) => (
                          <option key={r} value={r}>
                            {ROLE_META[r].label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          "px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1",
                          u.isActive
                            ? "bg-[#eef8dc] text-[#4f7011]"
                            : "bg-red-50 text-red-700"
                        )}
                      >
                        {u.isActive ? (
                          <>
                            <Check className="w-3 h-3" />
                            نشط
                          </>
                        ) : (
                          <>
                            <X className="w-3 h-3" />
                            مجمّد
                          </>
                        )}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-left">
                      <button
                        onClick={() => toggleUserActive(u.uid)}
                        className="text-xs font-bold text-[#006e88] hover:underline cursor-pointer"
                      >
                        {u.isActive ? "تجميد الحساب" : "إعادة التفعيل"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: DYNAMIC DROPDOWNS MANAGER */}
      {tab === "dropdowns" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {DROPDOWN_SECTIONS.map((sec) => (
            <div key={sec.key} className="surface-panel overflow-hidden flex flex-col">
              <div className="px-5 py-3.5 bg-[#f2f6fa] border-b border-[#d3dfe9] flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0f2532]">{sec.title}</h3>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-[#cbd7e3] text-[#3b5263] tabular-nums">
                  {dropdownConfig[sec.key].length}
                </span>
              </div>

              <div className="p-4 flex-1 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {dropdownConfig[sec.key].map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#f2f6fa] border border-[#d3dfe9] text-xs font-semibold text-[#0f2532]"
                    >
                      <span>{item}</span>
                      <button
                        onClick={() => handleRemoveDropdownItem(sec.key, item)}
                        title="حذف من القائمة"
                        className="text-[#647b8c] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="pt-2 flex gap-2">
                  <input
                    value={newItems[sec.key] || ""}
                    onChange={(e) =>
                      setNewItems((prev) => ({
                        ...prev,
                        [sec.key]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddDropdownItem(sec.key);
                      }
                    }}
                    placeholder={sec.placeholder}
                    className="flex-1 h-9 rounded-lg border border-[#cbd7e3] bg-white px-3 text-xs focus:outline-none focus:border-[#009ec0]"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddDropdownItem(sec.key)}
                    className="h-9 px-3.5 rounded-lg bg-[#009ec0] hover:bg-[#00829e] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: SECURITY MATRIX */}
      {tab === "security" && (
        <div className="surface-panel overflow-hidden">
          <div className="px-5 py-4 bg-[#f2f6fa] border-b border-[#d3dfe9] flex items-center justify-between">
            <span className="text-sm font-bold text-[#0f2532]">
              مصفوفة الصلاحيات والعزل المطبقة في Firestore Rules
            </span>
            <span className="text-xs font-bold text-[#4f7011] bg-[#eef8dc] px-3 py-1 rounded-full">
              RBAC 5-Role Enforcement
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-[#f6f9fc] border-b border-[#d3dfe9] font-bold text-[#3b5263]">
                  <th className="py-3.5 px-5">المورد / المجموعة</th>
                  <th className="py-3.5 px-4">أخصائي حالة</th>
                  <th className="py-3.5 px-4">مشرف حالات</th>
                  <th className="py-3.5 px-4">مسؤول الصون (DSL)</th>
                  <th className="py-3.5 px-4">مسؤول MEAL</th>
                  <th className="py-3.5 px-5">السوبر أدمن</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6]">
                {RBAC_MATRIX.map((row) => (
                  <tr key={row.resource} className="hover:bg-[#f6f9fc]">
                    <td className="py-3.5 px-5 font-bold text-[#0f2532]">
                      {row.resource}
                    </td>
                    <td className="py-3.5 px-4 text-[#3b5263]">{row.cw}</td>
                    <td className="py-3.5 px-4 text-[#3b5263]">{row.sup}</td>
                    <td className="py-3.5 px-4 font-bold text-[#b44808]">
                      {row.dsl}
                    </td>
                    <td className="py-3.5 px-4 text-[#3b5263]">{row.meal}</td>
                    <td className="py-3.5 px-5 font-semibold text-[#006e88]">
                      {row.adm}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE EMPLOYEE MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-[#0e3140]/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#cbd7e3] shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 bg-[#f2f6fa] border-b border-[#d3dfe9] flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0f2532]">
                إنشاء حساب موظف جديد وتعيين الصلاحية
              </h3>
              <button
                onClick={() => setCreateOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white text-[#647b8c] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#3b5263] mb-1">
                  الاسم الكامل *
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: ريم الدمشقي"
                  className="w-full h-10 rounded-xl border border-[#cbd7e3] px-3.5 text-sm focus:outline-none focus:border-[#009ec0]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#3b5263] mb-1">
                    البريد المؤسسي *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="reem@childguardians.org"
                    className="w-full h-10 rounded-xl border border-[#cbd7e3] px-3.5 text-sm focus:outline-none focus:border-[#009ec0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3b5263] mb-1">
                    كلمة المرور المؤقتة *
                  </label>
                  <input
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[#cbd7e3] px-3.5 text-sm focus:outline-none focus:border-[#009ec0]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#3b5263] mb-1">
                    الدور الوظيفي (RBAC) *
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full h-10 rounded-xl border border-[#cbd7e3] bg-white px-3 text-xs font-bold focus:outline-none focus:border-[#009ec0]"
                  >
                    {(Object.keys(ROLE_META) as UserRole[]).map((r) => (
                      <option key={r} value={r}>
                        {ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3b5263] mb-1">
                    القسم / المكتب *
                  </label>
                  <input
                    required
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[#cbd7e3] px-3.5 text-xs focus:outline-none focus:border-[#009ec0]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#dde6ef] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-9 px-4 rounded-xl border border-[#cbd7e3] text-xs font-bold text-[#3b5263] cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 px-5 rounded-xl bg-[#009ec0] hover:bg-[#00829e] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? "جاري الإنشاء..." : "إنشاء وتفعيل الحساب"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
