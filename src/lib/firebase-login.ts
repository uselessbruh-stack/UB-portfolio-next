import type { Auth } from "firebase-admin/auth";
import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
export const loginInput = z.discriminatedUnion("method", [
  z
    .object({ method: z.literal("password"), email, password: z.string().min(1).max(4096) })
    .strict(),
  z.object({ method: z.literal("request-link"), email }).strict(),
  z
    .object({ method: z.literal("email-link"), email, oobCode: z.string().min(1).max(2048) })
    .strict(),
]);

export const sessionAge = 8 * 60 * 60;
type Identity = Pick<Auth, "getUserByEmail" | "verifyIdToken" | "createSessionCookie">;
type Settings = { apiKey: string; origin: string };
export type LoginResult =
  | { kind: "link" | "denied" | "unavailable" | "limited" }
  | { kind: "signed-in"; session: string };

function errorCode(error: unknown) {
  return error && typeof error === "object" && "code" in error ? error.code : undefined;
}

// Only the server calls Firebase. Never accept an ID token, UID or redirect URL from the form.
export async function firebaseLogin(
  input: z.infer<typeof loginInput>,
  auth: Identity,
  settings: Settings,
  send: typeof fetch = fetch,
): Promise<LoginResult> {
  const requesting = input.method === "request-link";
  const denied: LoginResult = { kind: requesting ? "link" : "denied" };
  try {
    // Email-link sign-in can register a new account. Check membership both before
    // sending the email and when redeeming a code, including cross-device links.
    const user = await auth.getUserByEmail(input.email);
    if (user.disabled || !user.email || user.email.toLowerCase() !== input.email) return denied;

    let method: string;
    let payload: Record<string, unknown>;
    if (input.method === "request-link") {
      method = "sendOobCode";
      payload = {
        requestType: "EMAIL_SIGNIN",
        email: user.email,
        canHandleCodeInApp: true,
        continueUrl: new URL("/admin", settings.origin).href,
      };
    } else if (input.method === "password") {
      method = "signInWithPassword";
      payload = { email: user.email, password: input.password, returnSecureToken: true };
    } else {
      method = "signInWithEmailLink";
      payload = { email: user.email, oobCode: input.oobCode };
    }
    const response = await send(
      "https://identitytoolkit.googleapis.com/v1/accounts:" +
        method +
        "?key=" +
        encodeURIComponent(settings.apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12000),
        cache: "no-store",
        redirect: "error",
      },
    );
    const data = await response.json();
    if (!response.ok) {
      const code = String(data?.error?.message ?? "").split(" ")[0];
      if (response.status === 429 || code === "TOO_MANY_ATTEMPTS_TRY_LATER")
        return { kind: "limited" };
      if (
        [
          "EMAIL_NOT_FOUND",
          "INVALID_LOGIN_CREDENTIALS",
          "INVALID_PASSWORD",
          "USER_DISABLED",
          "INVALID_OOB_CODE",
          "EXPIRED_OOB_CODE",
          "INVALID_EMAIL",
        ].includes(code)
      )
        return denied;
      return { kind: "unavailable" };
    }
    if (requesting) return { kind: "link" };
    if (data.isNewUser || !data.idToken || data.localId !== user.uid) return denied;
    const claims = await auth.verifyIdToken(data.idToken, true);
    if (
      claims.uid !== user.uid ||
      claims.email?.toLowerCase() !== input.email ||
      claims.firebase.sign_in_provider !== "password" ||
      (input.method === "email-link" && !claims.email_verified) ||
      !claims.auth_time ||
      Math.abs(Date.now() / 1000 - claims.auth_time) > 300
    )
      return denied;
    const session = await auth.createSessionCookie(data.idToken, { expiresIn: sessionAge * 1000 });
    return { kind: "signed-in", session };
  } catch (error) {
    if (
      [
        "auth/user-not-found",
        "auth/user-disabled",
        "auth/id-token-revoked",
        "auth/id-token-expired",
      ].includes(String(errorCode(error)))
    )
      return denied;
    // Auth and network errors may contain tokens or endpoint parameters.
    return { kind: "unavailable" };
  }
}

export async function signupDisabled(
  projectId: string,
  accessToken: string,
  send: typeof fetch = fetch,
) {
  const response = await send(
    `https://identitytoolkit.googleapis.com/admin/v2/projects/${encodeURIComponent(projectId)}/config?fields=client`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok) throw new Error("Cannot read Firebase Authentication settings.");
  const config = await response.json();
  return config.client?.permissions?.disabledUserSignup === true;
}
