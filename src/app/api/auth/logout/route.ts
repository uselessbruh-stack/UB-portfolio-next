import { NextResponse } from "next/server";
import { cookieName } from "@/lib/auth";
import { checkOrigin, apiError } from "@/lib/http";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(cookieName, "", {
      path: "/",
      maxAge: 0,
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
    });
    return response;
  } catch (error) {
    return apiError(error);
  }
}
