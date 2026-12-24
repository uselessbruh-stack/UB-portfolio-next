import "server-only";
import { NextResponse } from "next/server";
import { isAdmin } from "./auth";
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function checkOrigin(request: Request) {
  const expected = process.env.APP_URL
    ? new URL(process.env.APP_URL).origin
    : new URL(request.url).origin;
  if (process.env.NODE_ENV === "production" && !process.env.APP_URL)
    throw new HttpError(503, "Set APP_URL to your production domain.");
  if (request.headers.get("origin") !== expected)
    throw new HttpError(403, "This request must come from this website.");
}
export async function requireAdmin(request?: Request) {
  if (request) checkOrigin(request);
  if (!(await isAdmin())) throw new HttpError(401, "Your session has expired. Sign in again.");
}
export async function readJson(request: Request, limit = 800_000) {
  if (!request.headers.get("content-type")?.includes("application/json"))
    throw new HttpError(415, "Expected JSON.");
  if (Number(request.headers.get("content-length") || 0) > limit)
    throw new HttpError(413, "Request is too large.");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "A request body is required.");
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new HttpError(413, "Request is too large.");
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "Invalid JSON.");
  }
}
export function apiError(error: unknown) {
  if (error instanceof HttpError)
    return NextResponse.json({ error: error.message }, { status: error.status });
  console.error("Portfolio API error:", error instanceof Error ? error.message : "Unknown error");
  return NextResponse.json(
    { error: "The service is unavailable. Please try again." },
    { status: 503 },
  );
}
