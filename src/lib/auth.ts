import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
export const cookieName = "ub-admin-session";
export const sessionAge = 60 * 60 * 8;
export function authConfigured() {
  return Boolean(
    process.env.ADMIN_PASSWORD_HASH?.startsWith("scrypt:") &&
      (process.env.SESSION_SECRET?.length ?? 0) >= 32 &&
      (process.env.NODE_ENV !== "production" || process.env.APP_URL?.startsWith("https://")),
  );
}
function secret() {
  if (!authConfigured()) throw new Error("Admin login is not configured");
  return new TextEncoder().encode(process.env.SESSION_SECRET);
}
function fingerprint() {
  return createHash("sha256")
    .update(process.env.ADMIN_PASSWORD_HASH ?? "")
    .digest("hex");
}
export async function createSession() {
  return new SignJWT({ version: fingerprint() })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(process.env.ADMIN_USERNAME || "admin")
    .setIssuer("ub-portfolio")
    .setAudience("ub-admin")
    .setIssuedAt()
    .setExpirationTime(`${sessionAge}s`)
    .sign(secret());
}
export async function isAdmin() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !authConfigured()) return false;
  try {
    const { payload } = await jwtVerify(token, secret(), {
      algorithms: ["HS256"],
      issuer: "ub-portfolio",
      audience: "ub-admin",
    });
    return (
      payload.sub === (process.env.ADMIN_USERNAME || "admin") && payload.version === fingerprint()
    );
  } catch {
    return false;
  }
}
