import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE_NAME,
  SessionPayload,
  signSessionPayload,
} from "@/lib/auth/session";
import { getAdminAuth, getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { UserRole } from "@/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const cookieStore = await cookies();

    // Mode A: Production Firebase ID Token exchange
    if (body.idToken && isFirebaseAdminConfigured()) {
      const adminAuth = getAdminAuth();
      const adminDb = getAdminDb();
      if (adminAuth && adminDb) {
        const decoded = await adminAuth.verifyIdToken(body.idToken);
        const userSnap = await adminDb.collection("users").doc(decoded.uid).get();
        const userData = userSnap.data();

        if (!userData || userData.isActive === false) {
          return NextResponse.json(
            { error: "الحساب غير مفعّل أو غير مصرح له بالدخول" },
            { status: 403 }
          );
        }

        const sessionCookie = await adminAuth.createSessionCookie(body.idToken, {
          expiresIn: 1000 * 60 * 60 * 24 * 5, // 5 days
        });

        cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 5,
        });

        return NextResponse.json({
          ok: true,
          mode: "firebase",
          user: {
            uid: decoded.uid,
            email: userData.email,
            fullName: userData.fullName,
            role: userData.role,
          },
        });
      }
    }

    // Mode B: Signed RBAC session cookie (local / preview mode)
    const payload: SessionPayload = {
      uid: String(body.uid || "usr-cw-1"),
      email: String(body.email || "sara.ahmad@childguardians.org"),
      fullName: String(body.fullName || "سارة الأحمد"),
      role: (body.role as UserRole) || "case_worker",
      isActive: true,
    };

    const signed = signSessionPayload(payload);
    cookieStore.set(SESSION_COOKIE_NAME, signed, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 5,
    });

    return NextResponse.json({ ok: true, mode: "signed_rbac", user: payload });
  } catch {
    return NextResponse.json({ error: "فشل إنشاء جلسة المصادقة" }, { status: 400 });
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  return NextResponse.json({ ok: true });
}
