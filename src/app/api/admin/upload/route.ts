import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { apiError, HttpError, readJson, requireAdmin } from "@/lib/http";
import { z } from "zod";
export const runtime = "nodejs";
// Signed direct uploads avoid serverless request limits. Only authenticated admins can request a signature.
export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    )
      throw new HttpError(
        503,
        "Connect Cloudinary to upload images. You can also use an HTTPS image URL.",
      );
    const parsed = z
      .object({
        size: z
          .number()
          .positive()
          .max(10 * 1024 * 1024),
        type: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]),
      })
      .safeParse(await readJson(request, 1000));
    if (!parsed.success)
      throw new HttpError(400, "Choose a JPEG, PNG, WebP, AVIF, or GIF under 10 MB.");
    const params = {
      timestamp: Math.floor(Date.now() / 1000),
      folder: "ub-portfolio",
      public_id: crypto.randomUUID(),
      allowed_formats: "jpg,jpeg,png,webp,avif,gif",
      overwrite: "false",
    };
    return NextResponse.json(
      {
        params,
        signature: cloudinary.utils.api_sign_request(params, process.env.CLOUDINARY_API_SECRET),
        apiKey: process.env.CLOUDINARY_API_KEY,
        cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
