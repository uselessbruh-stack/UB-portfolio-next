import "server-only";
import { unstable_cache } from "next/cache";
import {
  fetchProjectsFromGithub,
  fetchRepositoryDetails,
  type RepositoryDetails,
} from "./github-source";
class IncompleteDetails extends Error {
  constructor(public details: RepositoryDetails) {
    super("Some repository metadata could not be fetched");
  }
}
const cachedRepositoryDetails = unstable_cache(
  async (fullName: string, branch: string, pushedAt: string, primaryLanguage: string) => {
    const details = await fetchRepositoryDetails(
      { full_name: fullName, default_branch: branch, language: primaryLanguage || null },
      { token: process.env.GITHUB_TOKEN },
    );
    if (!details.complete) throw new IncompleteDetails(details);
    void pushedAt;
    return details;
  },
  ["github-repository-details-v3"],
  { revalidate: 86400, tags: ["github-repository-details"] },
);
export async function fetchGithubProjects() {
  return fetchProjectsFromGithub({
    token: process.env.GITHUB_TOKEN,
    loadDetails: async (repo) => {
      try {
        return await cachedRepositoryDetails(
          repo.full_name,
          repo.default_branch,
          repo.pushed_at,
          repo.language ?? "",
        );
      } catch (error) {
        if (error instanceof IncompleteDetails) return error.details;
        throw error;
      }
    },
  });
}
export const cachedGithubProjects = unstable_cache(fetchGithubProjects, ["github-inventory-v3"], {
  revalidate: 300,
  tags: ["github-projects"],
});
