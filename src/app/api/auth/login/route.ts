import { NextResponse } from "next/server";
import { authConfigured, cookieName } from "@/lib/auth";
import { firebaseAuth, publicSignupDisabled } from "@/lib/firebase";
import { firebaseLogin, loginInput, sessionAge } from "@/lib/firebase-login";
import { checkOrigin, readJson, apiError, HttpError } from "@/lib/http";
import { limitLogin } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    if (!authConfigured()) throw new HttpError(503, "Firebase admin sign-in is not configured.");
    const parsed = loginInput.safeParse(await readJson(request, 24000));
    if (!parsed.success)
      throw new HttpError(400, "Enter your email and the required sign-in details.");
    await limitLogin(parsed.data.method);
    if (!(await publicSignupDisabled())) {
      throw new HttpError(
        503,
        "Disable public account creation in Firebase Authentication settings before signing in.",
      );
    }
    const result = await firebaseLogin(parsed.data, firebaseAuth(), {
      apiKey: process.env.FIREBASE_WEB_API_KEY!.trim(),
      origin: process.env.APP_URL || new URL(request.url).origin,
    });
    if (result.kind === "denied")
      throw new HttpError(
        401,
        parsed.data.method === "email-link"
          ? "The link is invalid, expired, or for another email. Request a new link."
          : "Sign-in failed. Check your email and password.",
      );
    if (result.kind === "limited")
      throw new HttpError(429, "Too many attempts. Please try again later.");
    if (result.kind === "unavailable")
      throw new HttpError(
        503,
        "Firebase sign-in is unavailable. Check your Firebase configuration or try again later.",
      );
    const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
    if (result.kind === "signed-in")
      response.cookies.set(cookieName, result.session, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: sessionAge,
      });
    return response;
  } catch (error) {
    return apiError(
      error instanceof HttpError
        ? error
        : new HttpError(
            503,
            "Cannot verify Firebase settings. Check the Admin SDK credentials and Firestore access.",
          ),
    );
  }
}
