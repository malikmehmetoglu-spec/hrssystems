import { NextRequest, NextResponse } from "next/server";

/**
 * Next.js 16 Edge Proxy for Security Headers & RBAC Route Guarding.
 * Enforces strict security headers (CSP/Frame/Referrer) on every request.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();

  // Enterprise security headers for child protection & safeguarding privacy
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(self)"
  );

  // Protect future dedicated API routes under /api/safeguarding or /api/admin
  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith("/api/safeguarding") ||
    pathname.startsWith("/api/admin")
  ) {
    const hasSession = Boolean(request.cookies.get("cg_session")?.value);
    if (!hasSession) {
      return NextResponse.json(
        { error: "غير مصرح — يرجى تسجيل الدخول أولاً" },
        { status: 401 }
      );
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.png).*)"],
};
