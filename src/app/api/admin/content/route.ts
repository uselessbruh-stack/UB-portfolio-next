import { NextResponse } from "next/server";
import { z } from "zod";
import { contentSchema } from "@/lib/schema";
import { apiError, HttpError, readJson, requireAdmin } from "@/lib/http";
import { ConflictError, getPortfolio, readSaved, saveContent } from "@/lib/store";
import { firebaseConfigured } from "@/lib/firebase";
export const runtime = "nodejs";
export async function GET() {
  try {
    await requireAdmin();
    await readSaved();
    return NextResponse.json(
      {
        ...(await getPortfolio()),
        storage: firebaseConfigured() ? "Firebase" : "Local development",
        uploads: Boolean(
          process.env.CLOUDINARY_CLOUD_NAME &&
            process.env.CLOUDINARY_API_KEY &&
            process.env.CLOUDINARY_API_SECRET,
        ),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return apiError(error);
  }
}
export async function PUT(request: Request) {
  try {
    await requireAdmin(request);
    const parsed = z
      .object({ content: contentSchema, revision: z.number().int().nonnegative() })
      .safeParse(await readJson(request));
    if (!parsed.success)
      throw new HttpError(
        400,
        parsed.error.issues
          .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
          .slice(0, 3)
          .join("; "),
      );
    const content = parsed.data.content;
    if (content.projects.length === 0 && !(await getPortfolio()).sync.available) {
      // An unavailable inventory hides cards without erasing saved display preferences.
      content.projects = (await readSaved()).content.projects;
    }
    const revision = await saveContent(content, parsed.data.revision);
    return NextResponse.json({ revision }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ConflictError)
      return NextResponse.json({ error: error.message }, { status: 409 });
    return apiError(error);
  }
}
