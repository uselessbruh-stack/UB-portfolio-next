import type { Project } from "./schema";

export const githubOwner = "uselessbruh-stack";
export type GithubRepo = {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  default_branch: string;
  pushed_at: string;
  updated_at: string;
  stargazers_count: number;
  fork?: boolean;
  archived?: boolean;
  private?: boolean;
  disabled?: boolean;
};
export type TreeEntry = { path: string; type: string; sha?: string; mode?: string; size?: number };
export type RepositoryDetails = {
  languages: string[];
  frameworks: string[];
  images: string[];
  complete: boolean;
};
type SourceOptions = { fetcher?: typeof fetch; token?: string };
const compare = (a: string, b: string) =>
  a.localeCompare(b, "en", { numeric: true, sensitivity: "base" });
const ignoredPath =
  /(^|\/)(node_modules|vendor|\.git|dist|build|coverage|\.next|site-packages)(\/|$)/i;
const bitmap = /\.(png|jpe?g|webp|avif|gif)$/i;
const decoration =
  /(^|[/_. -])(logo|icon|favicon|badge|avatar|sprite|placeholder|loading|background|texture)(s|[/_. -]|$)/i;
const manifest =
  /(^|\/)(package\.json|requirements[^/]*\.txt|pyproject\.toml|cargo\.toml|go\.mod|pubspec\.yaml|pom\.xml|cmakelists\.txt|[^/]+\.csproj)$/i;

async function getJson<T>(path: string, options: SourceOptions): Promise<T> {
  const response = await (options.fetcher ?? fetch)(`https://api.github.com${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
  return response.json() as Promise<T>;
}
export function rawRepositoryUrl(fullName: string, ref: string, path: string, version?: string) {
  const url = `https://raw.githubusercontent.com/${fullName.split("/").map(encodeURIComponent).join("/")}/${encodeURIComponent(ref)}/${path.split("/").map(encodeURIComponent).join("/")}`;
  return version ? `${url}?v=${encodeURIComponent(version)}` : url;
}
async function getText(fullName: string, ref: string, path: string, options: SourceOptions) {
  // The API token stays on api.github.com, never on raw or README-provided hosts.
  const response = await (options.fetcher ?? fetch)(rawRepositoryUrl(fullName, ref, path), {
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (!response.ok || Number(response.headers.get("content-length") || 0) > 256_000)
    throw new Error("Repository text is unavailable");
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 256_000) {
      await reader.cancel();
      throw new Error("Repository text is too large");
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}
export function extractLanguages(result: Record<string, number>) {
  return Object.entries(result)
    .filter(([, bytes]) => typeof bytes === "number" && bytes > 0)
    .sort((a, b) => b[1] - a[1] || compare(a[0], b[0]))
    .map(([language]) => language);
}
function readmeImages(
  readme: string,
  readmePath: string,
  files: TreeEntry[],
  fullName: string,
  branch: string,
) {
  const images = new Set(files.map((file) => file.path));
  const references: string[] = [];
  const source = readme.replace(/```[\s\S]*?```|<!--[\s\S]*?-->/g, "");
  for (const match of source.matchAll(
    /!\[([^\]]*)\]\(\s*(?:<([^>]+)>|([^\s)]+))(?:\s+["'][^"']*["'])?\s*\)|<img\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi,
  )) {
    let target = match[2] || match[3] || match[4];
    if (!target || decoration.test(`${match[1] || ""}/${target}`)) continue;
    try {
      target = decodeURIComponent(target.split(/[?#]/)[0]);
      if (/^https?:\/\//i.test(target)) {
        const rawPrefix = `https://raw.githubusercontent.com/${fullName}/${branch}/`;
        const blobPrefix = `https://github.com/${fullName}/blob/${branch}/`;
        if (target.startsWith(rawPrefix)) target = target.slice(rawPrefix.length);
        else if (target.startsWith(blobPrefix)) target = target.slice(blobPrefix.length);
        else continue;
      } else if (target.startsWith("//") || /^[a-z]+:/i.test(target)) continue;
      else if (target.startsWith("/")) target = target.slice(1);
      else {
        const base = readmePath.split("/").slice(0, -1);
        for (const part of target.split("/")) {
          if (part === "..") base.pop();
          else if (part && part !== ".") base.push(part);
        }
        target = base.join("/");
      }
      if (images.has(target)) references.push(target);
    } catch {
      /* Ignore malformed links. */
    }
  }
  return [...new Set(references)];
}
export function discoverScreenshots(
  files: TreeEntry[],
  readme = "",
  readmePath = "README.md",
  fullName = `${githubOwner}/example`,
  branch = "main",
) {
  const candidates = files.filter(
    (file) =>
      file.type === "blob" &&
      file.mode !== "120000" &&
      bitmap.test(file.path) &&
      !ignoredPath.test(file.path) &&
      !decoration.test(file.path),
  );
  const references = readmeImages(readme, readmePath, candidates, fullName, branch);
  const rank = (path: string) => {
    const name = path.split("/").at(-1)!;
    if (
      /^(portfolio|preview|screenshot|cover|thumbnail|showcase)\.(png|jpe?g|webp|avif)$/i.test(name)
    )
      return 0;
    if (/(^|\/)(screenshots?|screen-shots?|previews?)(\/|$)/i.test(path)) return 1;
    if (
      /^(screenshot|screen[-_ ]?shot|preview|demo|showcase|capture)[-_. (\d]/i.test(name) ||
      /^demo\.(png|jpe?g|webp|avif|gif)$/i.test(name)
    )
      return 2;
    if (references.includes(path)) return 3;
    return 99;
  };
  return candidates
    .filter((file) => rank(file.path) < 99)
    .sort((a, b) => rank(a.path) - rank(b.path) || compare(a.path, b.path))
    .slice(0, 24);
}
const frameworkDependencies: Record<string, string> = {
  react: "React",
  "react-dom": "React",
  next: "Next.js",
  vue: "Vue.js",
  nuxt: "Nuxt",
  "@angular/core": "Angular",
  svelte: "Svelte",
  "@sveltejs/kit": "SvelteKit",
  vite: "Vite",
  electron: "Electron",
  "react-native": "React Native",
  expo: "Expo",
  express: "Express",
  fastify: "Fastify",
  "@nestjs/core": "NestJS",
  hono: "Hono",
  firebase: "Firebase",
  "firebase-admin": "Firebase",
  "@supabase/supabase-js": "Supabase",
  prisma: "Prisma",
  "@prisma/client": "Prisma",
  mongoose: "MongoDB",
  mongodb: "MongoDB",
  pg: "PostgreSQL",
  mysql2: "MySQL",
  "better-sqlite3": "SQLite",
  sqlite3: "SQLite",
  redis: "Redis",
  ioredis: "Redis",
  tailwindcss: "Tailwind CSS",
  bootstrap: "Bootstrap",
  "@mui/material": "Material UI",
  "@chakra-ui/react": "Chakra UI",
  three: "Three.js",
  "@react-three/fiber": "React Three Fiber",
  "framer-motion": "Framer Motion",
  gsap: "GSAP",
  "socket.io": "Socket.IO",
  "socket.io-client": "Socket.IO",
  d3: "D3.js",
  recharts: "Recharts",
  "chart.js": "Chart.js",
  cloudinary: "Cloudinary",
  "@tensorflow/tfjs": "TensorFlow.js",
  "onnxruntime-node": "ONNX Runtime",
};
const textFrameworks: [RegExp, string][] = [
  [/\bflask(?:[-_\w]*)(?=[\s=<>!~[;"',]|$)/im, "Flask"],
  [/\bdjango(?=[\s=<>!~[;"',]|$)/im, "Django"],
  [/\bfastapi(?=[\s=<>!~[;"',]|$)/im, "FastAPI"],
  [/\bstreamlit(?=[\s=<>!~[;"',]|$)/im, "Streamlit"],
  [/\bpandas(?=[\s=<>!~[;"',]|$)/im, "pandas"],
  [/\bnumpy(?=[\s=<>!~[;"',]|$)/im, "NumPy"],
  [/\bscikit[-_]learn(?=[\s=<>!~[;"',]|$)/im, "scikit-learn"],
  [/\btensorflow(?:[-_\w]*)(?=[\s=<>!~[;"',]|$)/im, "TensorFlow"],
  [/\btorch(?=[\s=<>!~[;"',]|$)/im, "PyTorch"],
  [/\b(?:pyqt[56]?|pyside[26])(?=[\s=<>!~[;"',]|$)/im, "Qt"],
  [/\bsqlalchemy(?=[\s=<>!~[;"',]|$)/im, "SQLAlchemy"],
  [/\bflutter\s*:/im, "Flutter"],
  [/\bspring-boot\b/i, "Spring Boot"],
  [/\bMicrosoft\.AspNetCore\b/i, "ASP.NET Core"],
  [/\bMicrosoft\.EntityFrameworkCore\b/i, "Entity Framework Core"],
  [/\b(?:find_package\s*\(\s*Qt[56]?|Qt[56]::)/i, "Qt"],
];
export function discoverFrameworks(files: { path: string; text: string }[]) {
  const frameworks = new Set<string>();
  for (const file of files) {
    if (/(^|\/)package\.json$/i.test(file.path)) {
      try {
        const pkg = JSON.parse(file.text);
        const dependencies = {
          ...pkg.dependencies,
          ...pkg.devDependencies,
          ...pkg.peerDependencies,
          ...pkg.optionalDependencies,
        };
        for (const name of Object.keys(dependencies))
          if (frameworkDependencies[name]) frameworks.add(frameworkDependencies[name]);
        if (pkg.engines?.node || dependencies.next || dependencies.express || dependencies.electron)
          frameworks.add("Node.js");
      } catch {
        /* Ignore malformed manifests. */
      }
    } else {
      const text = file.text.replace(/^\s*#.*$/gm, "");
      for (const [pattern, name] of textFrameworks) if (pattern.test(text)) frameworks.add(name);
    }
  }
  return [...frameworks].sort(compare);
}
export async function fetchRepositoryDetails(
  repo: Pick<GithubRepo, "full_name" | "default_branch" | "language">,
  options: SourceOptions = {},
): Promise<RepositoryDetails> {
  const path = repo.full_name.split("/").map(encodeURIComponent).join("/");
  const [languageResult, treeResult] = await Promise.allSettled([
    getJson<Record<string, number>>(`/repos/${path}/languages`, options),
    getJson<{ tree: TreeEntry[]; truncated?: boolean }>(
      `/repos/${path}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`,
      options,
    ),
  ]);
  const languages =
    languageResult.status === "fulfilled"
      ? extractLanguages(languageResult.value)
      : repo.language
        ? [repo.language]
        : [];
  const tree =
    treeResult.status === "fulfilled" && Array.isArray(treeResult.value.tree)
      ? treeResult.value.tree
      : [];
  const readmeFile = tree
    .filter(
      (file) =>
        file.type === "blob" &&
        file.mode !== "120000" &&
        /(^|\/)readme\.md$/i.test(file.path) &&
        !ignoredPath.test(file.path),
    )
    .sort(
      (a, b) => a.path.split("/").length - b.path.split("/").length || compare(a.path, b.path),
    )[0];
  const manifests = tree
    .filter(
      (file) =>
        file.type === "blob" &&
        file.mode !== "120000" &&
        manifest.test(file.path) &&
        !ignoredPath.test(file.path) &&
        (file.size ?? 0) <= 256_000,
    )
    .sort((a, b) => a.path.split("/").length - b.path.split("/").length || compare(a.path, b.path))
    .slice(0, 12);
  const paths = [
    ...new Set([...(readmeFile ? [readmeFile.path] : []), ...manifests.map((file) => file.path)]),
  ];
  const texts = await mapConcurrent(paths, 4, async (path) => {
    try {
      return {
        path,
        text: await getText(repo.full_name, repo.default_branch, path, options),
        ok: true,
      };
    } catch {
      return { path, text: "", ok: false };
    }
  });
  const readme = texts.find((file) => file.path === readmeFile?.path)?.text ?? "";
  const screenshots = discoverScreenshots(
    tree,
    readme,
    readmeFile?.path,
    repo.full_name,
    repo.default_branch,
  );
  return {
    languages,
    frameworks: discoverFrameworks(texts.filter((file) => manifest.test(file.path))),
    images: screenshots.map((file) =>
      rawRepositoryUrl(repo.full_name, repo.default_branch, file.path, file.sha),
    ),
    complete:
      languageResult.status === "fulfilled" &&
      treeResult.status === "fulfilled" &&
      !treeResult.value.truncated &&
      texts.every((file) => file.ok),
  };
}
async function mapConcurrent<T, R>(
  items: T[],
  concurrency: number,
  work: (item: T, index: number) => Promise<R>,
) {
  const result = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        result[index] = await work(items[index], index);
      }
    }),
  );
  return result;
}
export async function fetchProjectsFromGithub(
  options: SourceOptions & { loadDetails?: (repo: GithubRepo) => Promise<RepositoryDetails> } = {},
) {
  const repositories = new Map<number, GithubRepo>();
  for (let page = 1; page <= 10; page++) {
    const batch = await getJson<GithubRepo[]>(
      `/users/${githubOwner}/repos?type=owner&per_page=100&sort=updated&page=${page}`,
      options,
    );
    if (!Array.isArray(batch)) throw new Error("GitHub returned an invalid repository inventory");
    for (const repo of batch)
      if (
        repo.full_name?.toLowerCase() === `${githubOwner}/${repo.name}`.toLowerCase() &&
        !repo.private &&
        !repo.disabled &&
        repo.name.toLowerCase() !== githubOwner
      )
        repositories.set(repo.id, repo);
    if (batch.length < 100) break;
    if (page === 10) throw new Error("Repository inventory exceeds the supported limit");
  }
  let metadataWarnings = 0;
  const projects: Project[] = await mapConcurrent(
    [...repositories.values()],
    4,
    async (repo, index) => {
      let details: RepositoryDetails;
      try {
        details = await (options.loadDetails?.(repo) ?? fetchRepositoryDetails(repo, options));
      } catch {
        details = {
          languages: repo.language ? [repo.language] : [],
          frameworks: [],
          images: [],
          complete: false,
        };
      }
      if (!details.complete) metadataWarnings++;
      let homepage = "";
      try {
        if (repo.homepage && new URL(repo.homepage).protocol === "https:") homepage = repo.homepage;
      } catch {
        /* Ignore invalid homepages. */
      }
      return {
        id: `github-${repo.id}`,
        repo: repo.full_name,
        title: repo.name.replace(/[-_]/g, " "),
        description: repo.description ?? "",
        sourceUrl: `https://github.com/${repo.full_name}`,
        url: homepage,
        image: details.images[0] ?? "",
        images: details.images,
        category: "Open source",
        tags: [...new Set([...details.languages, ...details.frameworks])],
        languages: details.languages,
        featured: false,
        hidden: false,
        order: 100 + index,
        stars: repo.stargazers_count,
        language: details.languages[0] ?? "",
        updatedAt: repo.updated_at,
      };
    },
  );
  return { projects, syncedAt: new Date().toISOString(), metadataWarnings };
}
