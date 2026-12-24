import { NextResponse } from "next/server";
import { z } from "zod";
import { authConfigured, cookieName, createSession, sessionAge } from "@/lib/auth";
import { checkOrigin, readJson, apiError, HttpError } from "@/lib/http";
import { verifyPassword } from "@/lib/password";
import { limitLogin } from "@/lib/rate-limit";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    if (!authConfigured())
      throw new HttpError(
        503,
        "Admin login needs setup. Run npm run admin:setup, then restart the server.",
      );
    await limitLogin(request);
    const parsed = z
      .object({ username: z.string().min(1).max(100), password: z.string().min(1).max(256) })
      .safeParse(await readJson(request, 2000));
    if (!parsed.success) throw new HttpError(400, "Enter a valid username and password.");
    const validPassword = await verifyPassword(
      parsed.data.password,
      process.env.ADMIN_PASSWORD_HASH!,
    );
    if (!validPassword || parsed.data.username !== (process.env.ADMIN_USERNAME || "admin"))
      throw new HttpError(401, "Incorrect username or password.");
    const response = NextResponse.json({ ok: true });
    response.cookies.set(cookieName, await createSession(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: sessionAge,
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    return apiError(error);
  }
}
