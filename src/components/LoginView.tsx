"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ArrowLeft, Database, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { MOCK_USERS, ROLE_META } from "@/data/mock-data";
import { UserRole } from "@/types";
import { cn } from "@/lib/utils";

export function LoginView() {
  const { loginAsRole } = useApp();
  const [email, setEmail] = useState("sara.ahmad@childguardians.org");
  const [password, setPassword] = useState("••••••••••••");
  const [selectedRole, setSelectedRole] = useState<UserRole>("case_worker");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginAsRole(selectedRole);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f2f6fa]">
      {/* Luminous Brand Identity Column */}
      <div className="lg:w-[45%] relative overflow-hidden bg-white border-l border-[#dce5ee] p-8 lg:p-12 flex flex-col justify-between bg-soft-grid">
        {/* Soft ambient brand glow from logo colors */}
        <div className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#00b4d8]/12 blur-3xl" />
        <div className="pointer-events-none absolute bottom-10 -right-24 w-72 h-72 rounded-full bg-[#9bc53d]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-10 w-64 h-64 rounded-full bg-[#e86f25]/10 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <Image
              src="/logo.png"
              alt="حُرّاس الطفولة - Child Guardians"
              width={175}
              height={62}
              className="h-12 w-auto object-contain"
              priority
            />
            <span className="font-mono-code text-[11px] font-semibold px-2.5 py-1 rounded-md bg-[#f7fafc] border border-[#dce5ee] text-[#3b4a59]">
              v2.5 RTL
            </span>
          </div>

          <div className="mt-10">
            <div className="h-1.5 w-20 flex rounded-full overflow-hidden mb-5">
              <span className="w-1/2 bg-[#00b4d8]" />
              <span className="w-1/4 bg-[#9bc53d]" />
              <span className="w-1/4 bg-[#e86f25]" />
            </div>
            <h1 className="text-2xl lg:text-3xl font-extrabold leading-snug text-[#131b24]">
              المنصة المؤسسية الموحّدة لإدارة حالات الطفولة والصون
            </h1>
            <p className="mt-3 text-[#526273] text-sm leading-relaxed max-w-md">
              بيئة عمل عربية آمنة تجمع منهجية إدارة الحالات في{" "}
              <strong className="text-[#006a82]">Salesforce Nonprofit Cloud</strong>{" "}
              مع وحدة صون وحماية الطفل المشفّرة بمعايير{" "}
              <strong className="text-[#9c3f08]">Blue Data Systems</strong>.
            </p>
          </div>

          <div className="mt-8 space-y-3 max-w-md">
            <div className="rounded-xl bg-white/90 border border-[#dce5ee] p-3.5 flex items-start gap-3 shadow-2xs">
              <div className="w-8 h-8 rounded-lg bg-[#fef3eb] border border-[#f5cda9] text-[#e0631a] flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#131b24]">
                  تشفير خادمي لبلاغات الصون (AES-256-GCM)
                </div>
                <p className="text-[11px] text-[#64748b] mt-0.5 leading-relaxed">
                  عزل أمني كامل لبلاغات الصون ولا يُفك تشفيرها إلا في جلسة مسؤول
                  الصون (DSL).
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white/90 border border-[#dce5ee] p-3.5 flex items-start gap-3 shadow-2xs">
              <div className="w-8 h-8 rounded-lg bg-[#f2f9e4] border border-[#cde2a0] text-[#7da626] flex items-center justify-center shrink-0">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#131b24]">
                  دعم العمل الميداني دون اتصال (Offline Persistence)
                </div>
                <p className="text-[11px] text-[#64748b] mt-0.5 leading-relaxed">
                  حفظ محلي ومزامنة تلقائية للزيارات المنزلية والتقييمات الميدانية.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white/90 border border-[#dce5ee] p-3.5 flex items-start gap-3 shadow-2xs">
              <div className="w-8 h-8 rounded-lg bg-[#eaf8fc] border border-[#b6e3f0] text-[#009ec0] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#131b24]">
                  سجل تدقيق وتسلسل زمني غير قابل للتعديل
                </div>
                <p className="text-[11px] text-[#64748b] mt-0.5 leading-relaxed">
                  ختم زمني إلزامي لكل عملية فتح أو إجراء تحقيقي لضمان النزاهة
                  القانونية.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-5 border-t border-[#e4ecf3] flex items-center justify-between text-[11px] text-[#64748b]">
          <span>مؤسسة حُرّاس الطفولة — Child Guardians</span>
          <span className="font-mono-code">TLS 1.3 • RBAC ENFORCED</span>
        </div>
      </div>

      {/* Authentication & Role Gateway */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-lg cg-card overflow-hidden">
          <div className="px-6 py-4 bg-gradient-to-l from-[#eaf8fc]/70 via-white to-white border-b border-[#e4ecf3] flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#131b24]">
                بوابة المصادقة المؤسسية الموحّدة
              </h2>
              <p className="text-xs text-[#64748b] mt-0.5">
                تحقق الهوية وتفويض الصلاحيات المستندة إلى الدور (RBAC)
              </p>
            </div>
            <div className="w-9 h-9 rounded-lg bg-[#eaf8fc] border border-[#b6e3f0] text-[#009ec0] flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#3b4a59] mb-1">
                  البريد المؤسسي
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-9 rounded-lg border border-[#cfdbe6] px-3 text-xs font-mono-code text-[#131b24] focus:outline-none focus:border-[#009ec0]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3b4a59] mb-1">
                  كلمة المرور
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-9 rounded-lg border border-[#cfdbe6] px-3 text-xs text-[#131b24] focus:outline-none focus:border-[#009ec0]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-[#3b4a59]">
                  اختر جلسة الدور الوظيفي للمعاينة المباشرة:
                </label>
                <span className="font-mono-code text-[10px] text-[#64748b]">
                  5 RBAC Profiles
                </span>
              </div>
              <div className="divide-y divide-[#eef3f8] rounded-xl border border-[#dce5ee] overflow-hidden">
                {MOCK_USERS.map((u) => {
                  const active = selectedRole === u.role;
                  return (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => {
                        setSelectedRole(u.role);
                        setEmail(u.email);
                      }}
                      className={cn(
                        "w-full text-right px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors cursor-pointer",
                        active
                          ? "bg-[#eaf8fc] text-[#131b24]"
                          : "bg-white hover:bg-[#f7fafc] text-[#3b4a59]"
                      )}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "w-2 h-2 rounded-full shrink-0",
                              active ? "bg-[#009ec0]" : "bg-[#cbd5e1]"
                            )}
                          />
                          <span className="text-xs font-bold text-[#131b24]">
                            {ROLE_META[u.role].label}
                          </span>
                          <span className="text-[11px] text-[#64748b]">
                            — {u.fullName}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748b] mt-0.5 pr-4 truncate">
                          {ROLE_META[u.role].shortDesc}
                        </p>
                      </div>
                      <span className="font-mono-code text-[10px] text-[#006a82] shrink-0">
                        {u.role}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-gradient-to-b from-[#00b4d8] to-[#0093b3] hover:from-[#00a6c7] hover:to-[#00829e] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-[0_2px_6px_rgba(0,158,192,0.26),inset_0_1px_0_rgba(255,255,255,0.25)] transition-all cursor-pointer"
            >
              <span>الدخول إلى المنصة</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
