import test from "node:test";
import assert from "node:assert/strict";
import {
  firebaseLogin,
  loginInput,
  signupDisabled,
  sessionAge,
} from "../src/lib/firebase-login.ts";

const email = "admin@example.com";
const password = { method: "password", email, password: "test password" } as const;
const request = { method: "request-link", email } as const;
const confirm = { method: "email-link", email, oobCode: "one-time-code" } as const;
const settings = { apiKey: "test-key", origin: "https://example.com" };
const uid = "existing-uid";
const valid = { localId: uid, idToken: "valid-token" };
function fixture({
  disabled = false,
  missing = false,
  revoked = false,
  response = valid,
  status = 200,
  claims = {},
}: {
  disabled?: boolean;
  missing?: boolean;
  revoked?: boolean;
  response?: object;
  status?: number;
  claims?: object;
} = {}) {
  const calls: { url: string; body: object }[] = [];
  let sessions = 0;
  const auth = {
    async getUserByEmail(address: string) {
      assert.equal(address, email);
      if (missing) throw { code: "auth/user-not-found" };
      return { uid, email, disabled };
    },
    async verifyIdToken(token: string, checkRevoked: boolean) {
      assert.equal(token, "valid-token");
      assert.equal(checkRevoked, true);
      if (revoked) throw { code: "auth/id-token-revoked" };
      return {
        uid,
        email,
        email_verified: true,
        auth_time: Math.floor(Date.now() / 1000),
        firebase: { sign_in_provider: "password" },
        ...claims,
      };
    },
    async createSessionCookie(token: string, options: object) {
      assert.equal(token, "valid-token");
      assert.deepEqual(options, { expiresIn: sessionAge * 1000 });
      sessions++;
      return "firebase-cookie";
    },
  } as unknown as Parameters<typeof firebaseLogin>[1];
  const send: typeof fetch = async (url, init) => {
    assert.equal(init?.method, "POST");
    assert.equal(init?.redirect, "error");
    assert.equal(init?.cache, "no-store");
    calls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    return Response.json(response, { status });
  };
  return {
    calls,
    sessions: () => sessions,
    login: (input: Parameters<typeof firebaseLogin>[0]) =>
      firebaseLogin(input, auth, settings, send),
  };
}

test("login accepts normalized emails and rejects legacy credentials, signup, injected redirects and empty codes", () => {
  assert.equal(loginInput.parse({ ...password, email: "  Admin@EXAMPLE.com " }).email, email);
  for (const input of [
    { username: "admin", password: "test" },
    { method: "register", email },
    { ...request, continueUrl: "https://other.example" },
    { ...confirm, oobCode: "" },
    { ...password, password: "" },
    { ...password, idToken: "token" },
  ]) {
    assert.equal(loginInput.safeParse(input).success, false);
  }
});

test("unregistered and disabled users get no link or session, including at redemption", async () => {
  for (const options of [{ missing: true }, { disabled: true }]) {
    const f = fixture(options);
    assert.deepEqual(await f.login(request), { kind: "link" });
    assert.deepEqual(await f.login(password), { kind: "denied" });
    assert.deepEqual(await f.login(confirm), { kind: "denied" });
    assert.equal(f.calls.length, 0);
    assert.equal(f.sessions(), 0);
  }
});

test("password login verifies Firebase credentials before issuing a cookie", async () => {
  const f = fixture({ claims: { email_verified: false } });
  assert.deepEqual(await f.login(password), { kind: "signed-in", session: "firebase-cookie" });
  assert.match(f.calls[0].url, /accounts:signInWithPassword\?key=test-key$/);
  assert.deepEqual(f.calls[0].body, {
    email,
    password: password.password,
    returnSecureToken: true,
  });
  assert.equal(f.sessions(), 1);
});

test("request sends a link to the fixed admin URL and grants no access", async () => {
  const f = fixture({ response: { email } });
  assert.deepEqual(await f.login(request), { kind: "link" });
  assert.match(f.calls[0].url, /accounts:sendOobCode\?/);
  assert.deepEqual(f.calls[0].body, {
    email,
    continueUrl: "https://example.com/admin",
    requestType: "EMAIL_SIGNIN",
    canHandleCodeInApp: true,
  });
  assert.equal(f.sessions(), 0);
});

test("email link redemption requires the original email and one-time code", async () => {
  const f = fixture();
  assert.deepEqual(await f.login(confirm), { kind: "signed-in", session: "firebase-cookie" });
  assert.match(f.calls[0].url, /accounts:signInWithEmailLink\?/);
  assert.deepEqual(f.calls[0].body, { email, oobCode: confirm.oobCode });
  assert.equal(f.sessions(), 1);
});

test("new, substituted, revoked, stale and unverified link identities fail closed", async () => {
  for (const opts of [
    { response: { ...valid, isNewUser: true } },
    { response: { ...valid, localId: "other" } },
    { response: { mfaPendingCredential: "pending" } },
    { revoked: true },
    { claims: { uid: "other" } },
    { claims: { email: "other@example.com" } },
    { claims: { email_verified: false } },
    { claims: { auth_time: 1 } },
    { claims: { firebase: { sign_in_provider: "anonymous" } } },
  ]) {
    const f = fixture(opts);
    assert.deepEqual(await f.login(confirm), { kind: "denied" });
    assert.equal(f.sessions(), 0);
  }
});

test("invalid credentials, expired links, throttling and provider outages never create sessions", async () => {
  for (const [status, message, kind] of [
    [400, "INVALID_LOGIN_CREDENTIALS", "denied"],
    [400, "EXPIRED_OOB_CODE", "denied"],
    [429, "TOO_MANY_ATTEMPTS_TRY_LATER", "limited"],
    [500, "INTERNAL", "unavailable"],
  ] as const) {
    const f = fixture({ response: { error: { message } }, status });
    assert.deepEqual(await f.login(message === "EXPIRED_OOB_CODE" ? confirm : password), { kind });
    assert.equal(f.sessions(), 0);
  }
});

test("public registration must be explicitly disabled in the server's Firebase project", async () => {
  for (const disabledUserSignup of [true, false, undefined]) {
    const result = await signupDisabled("portfolio", "test-token", async (url, init) => {
      assert.equal(
        String(url),
        "https://identitytoolkit.googleapis.com/admin/v2/projects/portfolio/config?fields=client",
      );
      assert.equal(new Headers(init?.headers).get("authorization"), "Bearer test-token");
      return Response.json({ client: { permissions: { disabledUserSignup } } });
    });
    assert.equal(result, disabledUserSignup === true);
  }
  await assert.rejects(
    signupDisabled("portfolio", "test-token", async () => new Response(null, { status: 403 })),
  );
});
