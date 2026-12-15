"use client";

import React, { useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

export function LoginView() {
  const { loginWithCredentials } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setError(null);
    setLoading(true);
    const res = await loginWithCredentials(email, password);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || "فشل تسجيل الدخول");
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#f4f5f9]">
      {/* Right Brand Showcase Panel (Bento / Navy-Light Harmony) */}
      <div className="lg:w-[46%] relative overflow-hidden bg-white border-l border-[#edf0f5] p-8 lg:p-14 flex flex-col justify-between">
        <div className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#00a5c8]/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-12 -right-24 w-72 h-72 rounded-full bg-[#88b82e]/12 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 w-64 h-64 rounded-full bg-[#e86f25]/10 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center justify-between">
            <Image
              src="/logo.png"
              alt="حُرّاس الطفولة — Child Guardians"
              width={175}
              height={62}
              className="h-12 w-auto object-contain"
              priority
            />
            <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#f0f8e2] text-[#4f7212]">
              سوريا
            </span>
          </div>

          <div className="mt-12">
            <h1 className="text-2xl lg:text-3xl font-extrabold leading-snug text-[#1a2736]">
              النظام الموحد لإدارة الحالات والصون
            </h1>
            <p className="mt-3 text-[#526275] text-sm leading-relaxed max-w-md">
              منصة داخلية محمية لموظفي مؤسسة <strong>حُرّاس الطفولة</strong>{" "}
              تجمع إدارة حالات الأطفال مع وحدة الصون المشفّرة وفق أعلى معايير
              السرية وحماية البيانات.
            </p>
          </div>

          <div className="mt-8 space-y-3 max-w-md">
            <div className="rounded-2xl bg-[#f7f8fc] p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#fef2ea] text-[#e86f25] flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#1a2736]">
                  تشفير خادمي لبلاغات الصون (AES-256-GCM)
                </div>
                <p className="text-[11px] text-[#526275] mt-0.5 leading-relaxed">
                  عزل أمني تام على مستوى قاعدة البيانات (PostgreSQL RLS) والتشفير.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#f7f8fc] p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#e6f7fb] text-[#00a5c8] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-[#1a2736]">
                  وصول مصرح به ومراقب (RBAC & Audit Log)
                </div>
                <p className="text-[11px] text-[#526275] mt-0.5 leading-relaxed">
                  تُضبط صلاحيات كل موظف تلقائياً وفق دوره المعتمد من مدير النظام.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-5 border-t border-[#f1f3f8] flex items-center justify-between text-xs text-[#8a97a8]">
          <span>مؤسسة حُرّاس الطفولة — Child Guardians</span>
          <span>Supabase Auth • RLS</span>
        </div>
      </div>

      {/* Left Clean Authentication Card */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md surface-panel p-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#1a2736]">
                تسجيل الدخول
              </h2>
              <p className="text-xs text-[#8a97a8] mt-1">
                أدخل بريدك المؤسسي وكلمة المرور للوصول إلى مساحة عملك
              </p>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-[#e6f7fb] text-[#00a5c8] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
          </div>

          {error && (
            <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#526275] mb-1.5">
                البريد الإلكتروني المؤسسي
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@childguardians.org"
                dir="ltr"
                className="w-full h-11 rounded-2xl bg-[#f4f5f9] focus:bg-white border border-transparent focus:border-[#00a5c8] px-4 text-sm text-[#1a2736] focus:outline-none transition-all text-right"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#526275] mb-1.5">
                كلمة المرور
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  dir="ltr"
                  className="w-full h-11 rounded-2xl bg-[#f4f5f9] focus:bg-white border border-transparent focus:border-[#00a5c8] pl-11 pr-4 text-sm text-[#1a2736] focus:outline-none transition-all text-right"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a97a8] hover:text-[#1a2736] cursor-pointer"
                  aria-label="إظهار أو إخفاء كلمة المرور"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 mt-2 rounded-full bg-[#24384d] hover:bg-[#1a2b3c] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-[0_6px_16px_-4px_rgba(36,56,77,0.4)] transition-all cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? "جاري التحقق..." : "دخول إلى المنصة"}</span>
              {!loading && <ArrowLeft className="w-4 h-4" />}
            </button>
          </form>

          <p className="text-[11px] text-center text-[#8a97a8] leading-relaxed">
            في حال نسيان كلمة المرور أو طلب حساب جديد، يرجى التواصل مع{" "}
            <strong className="text-[#526275]">مدير النظام التقني</strong>.
          </p>
        </div>
      </div>
    </div>
  );
}
