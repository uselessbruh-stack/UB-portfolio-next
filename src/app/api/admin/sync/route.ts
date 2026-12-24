import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { apiError, requireAdmin } from "@/lib/http";
import { fetchGithubProjects } from "@/lib/github";
export async function POST(request: Request) {
  try {
    await requireAdmin(request);
    const result = await fetchGithubProjects();
    revalidateTag("github-projects", { expire: 0 });
    return NextResponse.json(result);
  } catch (error) {
    return apiError(error);
  }
}
