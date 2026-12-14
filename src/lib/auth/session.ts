import crypto from "crypto";
import { cookies } from "next/headers";
import { UserRole } from "@/types";
import { getAdminAuth, getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

export const SESSION_COOKIE_NAME = "cg_session";

export interface SessionPayload {
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
}

function getSigningSecret(): string {
  return (
    process.env.SESSION_COOKIE_SECRET ||
    "child-guardians-syria-session-secret-replace-in-prod"
  );
}

export function signSessionPayload(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifySignedSession(token: string): SessionPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(data)
    .digest("base64url");
  if (sig !== expectedSig) return null;
  try {
    return JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;

  // 1. Try Firebase Admin session cookie if configured
  if (isFirebaseAdminConfigured() && !raw.includes(".")) {
    const adminAuth = getAdminAuth();
    const adminDb = getAdminDb();
    if (adminAuth && adminDb) {
      try {
        const decoded = await adminAuth.verifySessionCookie(raw, true);
        const snap = await adminDb.collection("users").doc(decoded.uid).get();
        const userData = snap.data();
        if (!userData || userData.isActive === false) return null;
        return {
          uid: decoded.uid,
          email: userData.email || decoded.email || "",
          fullName: userData.fullName || "",
          role: userData.role as UserRole,
          isActive: true,
        };
      } catch {
        // Fall through to signed session check
      }
    }
  }

  // 2. Verify signed HMAC session cookie
  return verifySignedSession(raw);
}
