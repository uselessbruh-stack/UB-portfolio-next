import type { Project } from "./schema";

export function mergeProjects(curated: Project[], remote: Project[]): Project[] {
  const byRepo = new Map(curated.filter((p) => p.repo).map((p) => [p.repo.toLowerCase(), p]));
  const merged = remote.map((project) => {
    const override = byRepo.get(project.repo.toLowerCase());
    return override
      ? {
          ...project,
          id: override.id,
          title: override.title,
          category: override.category,
          featured: override.featured,
          hidden: override.hidden,
          order: override.order,
        }
      : project;
  });
  return merged.sort(
    (a, b) =>
      Number(b.featured) - Number(a.featured) ||
      a.order - b.order ||
      a.title.localeCompare(b.title),
  );
}
