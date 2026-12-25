import "server-only";
import { database } from "./firebase";
import { HttpError } from "./http";

// Separate budgets keep a burst of email requests from blocking link redemption.
export async function limitLogin(method: "password" | "request-link" | "email-link") {
  const db = database();
  const ref = db.doc(`loginLimits/firebase-${method}`);
  const now = Date.now();
  const allowed = await db.runTransaction(async (tx) => {
    const stored = (await tx.get(ref)).data();
    const current =
      stored && stored.reset > now ? stored : { count: 0, reset: now + 15 * 60 * 1000 };
    if (current.count >= (method === "request-link" ? 5 : 10)) return false;
    tx.set(ref, { count: current.count + 1, reset: current.reset });
    return true;
  });
  if (!allowed) throw new HttpError(429, "Too many sign-in attempts. Try again in 15 minutes.");
}
