import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  SESSION_COOKIE_NAME,
  SessionPayload,
  signSessionPayload,
} from "@/lib/auth/session";
import { ROLE_META } from "@/data/mock-data";
import { UserRole } from "@/types";

export async function POST(request: Request) {
  try {
    const { email, password } = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const cleanEmail = (email || "").trim().toLowerCase();
    if (!cleanEmail || !password) {
      return NextResponse.json(
        { error: "يرجى إدخال البريد الإلكتروني وكلمة المرور" },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const admin = getSupabaseAdmin();

    if (!supabaseUrl || !publishableKey || !admin) {
      return NextResponse.json(
        { error: "إعدادات مصادقة Supabase غير مكتملة على الخادم" },
        { status: 500 }
      );
    }

    // 1. Authenticate credentials against Supabase Auth
    const authClient = createClient(supabaseUrl, publishableKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: authData, error: authError } =
      await authClient.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "البريد الإلكتروني أو كلمة المرور غير صحيحة" },
        { status: 401 }
      );
    }

    // 2. Fetch authoritative profile & role from public.profiles
    const { data: profile, error: profileErr } = await admin
      .from("profiles")
      .select("*")
      .or(`auth_user_id.eq.${authData.user.id},email.eq.${cleanEmail}`)
      .maybeSingle();

    if (profileErr || !profile) {
      return NextResponse.json(
        { error: "لا يوجد ملف موظف مرتبط بهذا الحساب — تواصل مع مدير النظام" },
        { status: 403 }
      );
    }

    if (profile.is_active === false) {
      return NextResponse.json(
        { error: "هذا الحساب مجمّد حالياً — تواصل مع مدير النظام التقني" },
        { status: 403 }
      );
    }

    // Ensure auth_user_id is linked on first login
    if (!profile.auth_user_id) {
      await admin
        .from("profiles")
        .update({ auth_user_id: authData.user.id })
        .eq("id", profile.id);
    }

    const role = profile.role as UserRole;
    const payload: SessionPayload = {
      uid: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      role,
      isActive: true,
    };

    const signed = signSessionPayload(payload);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, signed, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 5, // 5 days
    });

    return NextResponse.json({
      ok: true,
      user: {
        uid: profile.id,
        fullName: profile.full_name,
        email: profile.email,
        role,
        roleLabel: ROLE_META[role]?.label || role,
        department: profile.department,
        isActive: profile.is_active,
        avatarInitials: profile.avatar_initials || profile.full_name.slice(0, 2),
        createdAt: String(profile.created_at || "").split("T")[0],
      },
    });
  } catch {
    return NextResponse.json(
      { error: "تعذر إتمام تسجيل الدخول، يرجى المحاولة مجدداً" },
      { status: 500 }
    );
  }
}
