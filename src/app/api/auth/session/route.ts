import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getServerSession, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { ROLE_META } from "@/data/mock-data";
import { UserRole } from "@/types";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  const admin = getSupabaseAdmin();
  if (admin) {
    const { data: profile } = await admin
      .from("profiles")
      .select("*")
      .eq("id", session.uid)
      .maybeSingle();

    if (!profile || profile.is_active === false) {
      const cookieStore = await cookies();
      cookieStore.delete(SESSION_COOKIE_NAME);
      return NextResponse.json({ authenticated: false, user: null });
    }

    const role = profile.role as UserRole;
    return NextResponse.json({
      authenticated: true,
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
  }

  return NextResponse.json({ authenticated: false, user: null });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  return NextResponse.json({ ok: true });
}
