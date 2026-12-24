import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { hashPassword, verifyPassword } from "../src/lib/password.ts";
import { mergeProjects } from "../src/lib/project-merge.ts";
import type { Project } from "../src/lib/schema.ts";

const project = (patch: Partial<Project> = {}): Project => ({
  id: "github-1",
  repo: "uselessbruh-stack/example",
  title: "Example",
  description: "From GitHub",
  category: "Open source",
  tags: ["TypeScript"],
  image: "",
  sourceUrl: "https://github.com/uselessbruh-stack/example",
  url: "",
  featured: false,
  hidden: false,
  order: 100,
  ...patch,
});
test("password hashes use a fresh salt and verify only the supplied password", async () => {
  const password = "a-long-test-password-42";
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.notEqual(first, second);
  assert.equal(first.includes(password), false);
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword("wrong-password", first), false);
});
test("malformed password hashes fail closed", async () => {
  for (const value of [
    "",
    "plain:password",
    "scrypt:abc:def",
    "scrypt:" + "a".repeat(64) + ":invalid",
  ])
    assert.equal(await verifyPassword("password", value), false);
});
test("GitHub controls content while preserving display preferences and hidden state", () => {
  const edited = project({
    id: "legacy-example",
    title: "My title",
    description: "My description",
    image: "/assets/hero.png",
    hidden: true,
    featured: true,
    repo: "uselessbruh-stack/EXAMPLE",
  });
  const fresh = project({
    stars: 17,
    language: "Python",
    languages: ["Python", "HTML", "CSS", "JavaScript"],
    tags: ["Python", "HTML", "CSS", "JavaScript", "Flask"],
    image:
      "https://raw.githubusercontent.com/uselessbruh-stack/example/main/docs/screenshots/preview.png",
    images: [
      "https://raw.githubusercontent.com/uselessbruh-stack/example/main/docs/screenshots/preview.png",
    ],
    updatedAt: "2026-12-24T00:00:00Z",
  });
  const result = mergeProjects([edited], [fresh]);
  assert.equal(result.length, 1);
  assert.equal(result[0].id, "legacy-example");
  assert.equal(result[0].title, "My title");
  assert.equal(result[0].description, "From GitHub");
  assert.equal(result[0].hidden, true);
  assert.equal(result[0].image, fresh.image);
  assert.deepEqual(result[0].images, fresh.images);
  assert.deepEqual(result[0].tags, fresh.tags);
  assert.deepEqual(result[0].languages, fresh.languages);
  assert.equal(result[0].stars, 17);
  assert.equal(result[0].language, "Python");
});
test("deleted, renamed, private, and manual projects cannot survive a GitHub inventory refresh", () => {
  const manual = project({
    id: "manual",
    repo: "",
    title: "Personal work",
    featured: true,
    order: 5,
  });
  const unavailable = project({ id: "unavailable", repo: "uselessbruh-stack/offline", order: 3 });
  const added = project({ id: "new", repo: "uselessbruh-stack/new", order: 1 });
  const result = mergeProjects([manual, unavailable], [added]);
  assert.deepEqual(
    result.map((item) => item.id),
    ["new"],
  );
  assert.deepEqual(
    mergeProjects([manual, unavailable], []).map((item) => item.id),
    [],
  );
});
test("all original project screenshots resolve to existing public assets", async () => {
  const projects: Project[] = JSON.parse(
    await readFile(new URL("../src/data/projects.json", import.meta.url), "utf8"),
  );
  assert.equal(projects.length, 14);
  assert.equal(new Set(projects.map((item) => item.id)).size, projects.length);
  await Promise.all(
    projects.map(async (item) => {
      assert.match(item.repo, /^uselessbruh-stack\//);
      if (item.image)
        assert.ok(
          (await readFile(new URL(`../public${item.image}`, import.meta.url))).byteLength > 0,
        );
    }),
  );
});
