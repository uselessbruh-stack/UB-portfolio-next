import "server-only";
import { createHash } from "node:crypto";
import { database, firebaseConfigured } from "./firebase";
import { HttpError } from "./http";
const attempts = new Map<string, { count: number; reset: number }>();
export async function limitLogin(request: Request) {
  // One small, shared login budget also prevents bypasses through spoofed IP headers.
  const key = createHash("sha256")
    .update(`admin:${process.env.ADMIN_USERNAME || "admin"}`)
    .digest("hex");
  const now = Date.now();
  const duration = 15 * 60 * 1000;
  let allowed: boolean;
  if (firebaseConfigured()) {
    allowed = await database().runTransaction(async (tx) => {
      const ref = database().doc(`loginLimits/${key}`);
      const snapshot = await tx.get(ref);
      const stored = snapshot.data();
      const current =
        stored && stored.reset > now
          ? { count: Number(stored.count), reset: Number(stored.reset) }
          : { count: 0, reset: now + duration };
      if (current.count >= 10) return false;
      tx.set(ref, { count: current.count + 1, reset: current.reset });
      return true;
    });
  } else {
    if (process.env.NODE_ENV === "production")
      throw new HttpError(503, "Connect Firebase to enable production login.");
    const stored = attempts.get(key);
    const current = stored && stored.reset > now ? stored : { count: 0, reset: now + duration };
    allowed = current.count < 10;
    if (allowed) {
      current.count++;
      attempts.set(key, current);
    }
  }
  void request;
  if (!allowed) throw new HttpError(429, "Too many sign-in attempts. Try again in 15 minutes.");
}
