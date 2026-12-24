import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverScreenshots,
  discoverFrameworks,
  extractLanguages,
  fetchProjectsFromGithub,
  fetchRepositoryDetails,
  rawRepositoryUrl,
  type GithubRepo,
  type TreeEntry,
} from "../src/lib/github-source.ts";
const repo = (name = "example", patch: Partial<GithubRepo> = {}): GithubRepo => ({
  id: 1,
  name,
  full_name: `uselessbruh-stack/${name}`,
  description: "Actual GitHub description",
  html_url: `https://github.com/uselessbruh-stack/${name}`,
  homepage: "https://example.com",
  language: "Python",
  default_branch: "main",
  pushed_at: "2026-12-24T00:00:00Z",
  updated_at: "2026-12-24T00:00:00Z",
  stargazers_count: 2,
  ...patch,
});
const blob = (path: string, patch: Partial<TreeEntry> = {}): TreeEntry => ({
  path,
  type: "blob",
  sha: "image-version",
  ...patch,
});
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
const details = {
  languages: ["Python", "JavaScript", "HTML", "CSS"],
  frameworks: ["Flask", "React"],
  images: [
    "https://raw.githubusercontent.com/uselessbruh-stack/example/main/docs/screenshots/preview.png",
  ],
  complete: true,
};

test("the displayed inventory contains only the account's current public repositories", async () => {
  const fetcher: typeof fetch = async () =>
    json([
      repo(),
      repo("forked-work", { id: 2, fork: true }),
      repo("archived-work", { id: 3, archived: true }),
      repo("private", { id: 4, private: true }),
      repo("disabled", { id: 5, disabled: true }),
      repo("uselessbruh-stack", { id: 6 }),
      repo("foreign", { id: 7, full_name: "other-owner/foreign" }),
    ]);
  const result = await fetchProjectsFromGithub({ fetcher, loadDetails: async () => details });
  assert.deepEqual(
    result.projects.map((project) => project.repo),
    [
      "uselessbruh-stack/example",
      "uselessbruh-stack/forked-work",
      "uselessbruh-stack/archived-work",
    ],
  );
  assert.equal(result.projects[0].description, "Actual GitHub description");
  assert.deepEqual(result.projects[0].languages, details.languages);
  assert.deepEqual(result.projects[0].tags, [...details.languages, ...details.frameworks]);
  assert.equal(result.projects[0].image, details.images[0]);
});
test("repositories without descriptions stay empty instead of gaining invented text", async () => {
  const result = await fetchProjectsFromGithub({
    fetcher: async () => json([repo("empty", { description: null })]),
    loadDetails: async () => details,
  });
  assert.equal(result.projects[0].description, "");
});
test("pagination reads the complete inventory instead of just the first page", async () => {
  const calls: string[] = [];
  const result = await fetchProjectsFromGithub({
    fetcher: async (input) => {
      const url = String(input);
      calls.push(url);
      return json(
        url.includes("page=2")
          ? [repo("last", { id: 101 })]
          : Array.from({ length: 100 }, (_, index) => repo(`project-${index}`, { id: index + 1 })),
      );
    },
    loadDetails: async () => details,
  });
  assert.equal(result.projects.length, 101);
  assert.equal(calls.length, 2);
});
test("all reported languages are retained in byte order", () => {
  assert.deepEqual(
    extractLanguages({ HTML: 10, Python: 500, CSS: 5, JavaScript: 200, C: 1, Empty: 0 }),
    ["Python", "JavaScript", "HTML", "CSS", "C"],
  );
});
test("screenshot discovery supports conventional names, galleries, spaces, and README references", () => {
  const files = [
    blob("assets/logo.png"),
    blob("node_modules/dependency/screenshot.png"),
    blob("docs/screenshots/preview.png"),
    blob("docs/screenshots/10.png"),
    blob("docs/screenshots/2.png"),
    blob("assets/dashboard.png"),
    blob("assets/background.jpg"),
    blob("docs/Screenshot 2026.png"),
    blob("random-photo.jpg"),
    blob("screenshots/symlink.png", { mode: "120000" }),
  ];
  const images = discoverScreenshots(
    files,
    "![App](assets/dashboard.png)\n![Badge](https://img.shields.io/badge/test-green)\n![External](https://example.com/not-in-repo.png)",
  );
  assert.deepEqual(
    images.map((image) => image.path),
    [
      "docs/screenshots/preview.png",
      "docs/screenshots/2.png",
      "docs/screenshots/10.png",
      "docs/Screenshot 2026.png",
      "assets/dashboard.png",
    ],
  );
  assert.equal(
    rawRepositoryUrl(
      "uselessbruh-stack/example",
      "feature/screens",
      "docs/Screenshot 1.png",
      "abc",
    ),
    "https://raw.githubusercontent.com/uselessbruh-stack/example/feature%2Fscreens/docs/Screenshot%201.png?v=abc",
  );
});
test("relative and same-repository README images resolve on the default branch", () => {
  const files = [blob("media/app.png"), blob("media/other.webp")];
  const readme =
    '![App](../media/app.png)\n<img src="https://github.com/uselessbruh-stack/example/blob/develop/media/other.webp" />';
  assert.deepEqual(
    discoverScreenshots(
      files,
      readme,
      "docs/README.md",
      "uselessbruh-stack/example",
      "develop",
    ).map((image) => image.path),
    ["media/app.png", "media/other.webp"],
  );
});
test("frameworks come from tracked dependency manifests and deduplicate across workspaces", () => {
  const frameworks = discoverFrameworks([
    {
      path: "frontend/package.json",
      text: JSON.stringify({
        dependencies: { react: "19", next: "16", firebase: "13" },
        devDependencies: { tailwindcss: "4" },
      }),
    },
    { path: "requirements.txt", text: "Flask>=3\npandas==2\nnumpy>=2\n# torch==2" },
    { path: "broken/package.json", text: "invalid json" },
  ]);
  assert.deepEqual(frameworks, [
    "Firebase",
    "Flask",
    "Next.js",
    "Node.js",
    "NumPy",
    "pandas",
    "React",
    "Tailwind CSS",
  ]);
});
test("repository metadata fetches languages, screenshots and stack without leaking the API token", async () => {
  const fetcher: typeof fetch = async (input, init) => {
    const url = String(input);
    if (url.startsWith("https://api.github.com"))
      assert.equal(new Headers(init?.headers).get("Authorization"), "Bearer test-token");
    else assert.equal(new Headers(init?.headers).has("Authorization"), false);
    if (url.endsWith("/languages")) return json({ Python: 30, HTML: 10, CSS: 5, JavaScript: 4 });
    if (url.includes("/git/trees/"))
      return json({
        truncated: false,
        tree: [blob("README.md"), blob("docs/screenshots/preview.png"), blob("requirements.txt")],
      });
    if (url.endsWith("README.md")) return new Response("![Preview](docs/screenshots/preview.png)");
    if (url.endsWith("requirements.txt")) return new Response("Flask>=3\nnumpy>=2");
    throw new Error("Unexpected request: " + url);
  };
  const result = await fetchRepositoryDetails(repo(), { fetcher, token: "test-token" });
  assert.deepEqual(result.languages, ["Python", "HTML", "CSS", "JavaScript"]);
  assert.deepEqual(result.frameworks, ["Flask", "NumPy"]);
  assert.equal(result.complete, true);
  assert.match(result.images[0], /docs\/screenshots\/preview.png\?v=image-version$/);
});
test("missing metadata is reported without fabricating screenshots or losing verified projects", async () => {
  const result = await fetchProjectsFromGithub({
    fetcher: async () => json([repo()]),
    loadDetails: async () => {
      throw new Error("rate limited");
    },
  });
  assert.equal(result.projects.length, 1);
  assert.equal(result.projects[0].image, "");
  assert.equal(result.metadataWarnings, 1);
  assert.deepEqual(result.projects[0].tags, ["Python"]);
  await assert.rejects(
    fetchProjectsFromGithub({ fetcher: async () => json({ message: "rate limited" }, 403) }),
    /GitHub returned 403/,
  );
});
