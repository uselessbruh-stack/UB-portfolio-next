import "server-only";
import { cookies } from "next/headers";
import { firebaseAuth, firebaseConfigured } from "./firebase";

export const cookieName = "ub-admin-session";
export function authConfigured() {
  return Boolean(
    firebaseConfigured() &&
      process.env.FIREBASE_WEB_API_KEY?.trim() &&
      (process.env.NODE_ENV !== "production" || process.env.APP_URL?.startsWith("https://")),
  );
}

export async function isAdmin() {
  const session = (await cookies()).get(cookieName)?.value;
  if (!session || !authConfigured()) return false;
  try {
    // Also reject sessions for deleted, disabled or revoked Firebase users.
    const claims = await firebaseAuth().verifySessionCookie(session, true);
    return Boolean(claims.uid && claims.email && claims.firebase.sign_in_provider === "password");
  } catch {
    return false;
  }
}
