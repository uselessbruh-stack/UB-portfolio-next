import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { defaults } from "@/data/defaults";
import { contentSchema, type Content } from "./schema";
import { database, firebaseConfigured } from "./firebase";
import { cachedGithubProjects } from "./github";
import { mergeProjects } from "./project-merge";
import { migrateOriginalInventory, migrateOriginalTheme } from "./theme";

export class ConflictError extends Error {}
type Saved = { content: Content; revision: number };
const localPath = path.join(process.cwd(), ".data", "site.json");
const normalizeContent = (content: Content) => {
  const updated = migrateOriginalTheme(migrateOriginalInventory(content, defaults.technologies));
  const originalFocus = new Set(["mca", "development", "bioinformatics", "learning"]);
  return updated.services.length === 4 &&
    updated.services.every((service) => originalFocus.has(service.id))
    ? { ...updated, services: structuredClone(defaults.services) }
    : updated;
};
export async function readSaved(): Promise<Saved> {
  if (firebaseConfigured()) {
    const snapshot = await database().doc("portfolio/content").get();
    if (snapshot.exists) {
      const data = snapshot.data()!;
      return {
        content: normalizeContent(contentSchema.parse(data.content)),
        revision: data.revision ?? 0,
      };
    }
  } else if (process.env.NODE_ENV !== "production") {
    try {
      const saved = JSON.parse(await readFile(localPath, "utf8"));
      return {
        content: normalizeContent(contentSchema.parse(saved.content)),
        revision: saved.revision,
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return { content: structuredClone(defaults), revision: 0 };
}
let writeQueue: Promise<unknown> = Promise.resolve();
export async function saveContent(content: Content, expectedRevision: number): Promise<number> {
  if (firebaseConfigured())
    return database().runTransaction(async (transaction) => {
      const ref = database().doc("portfolio/content");
      const snapshot = await transaction.get(ref);
      const revision = snapshot.data()?.revision ?? 0;
      if (revision !== expectedRevision)
        throw new ConflictError("Content changed in another tab. Reload before saving.");
      transaction.set(ref, {
        content,
        revision: revision + 1,
        updatedAt: new Date().toISOString(),
      });
      return revision + 1;
    });
  if (process.env.NODE_ENV === "production")
    throw new Error("Configure Firebase before saving production content.");
  const operation = writeQueue.then(async () => {
    const saved = await readSaved();
    if (saved.revision !== expectedRevision)
      throw new ConflictError("Content changed in another tab. Reload before saving.");
    await mkdir(path.dirname(localPath), { recursive: true });
    const temp = `${localPath}.${crypto.randomUUID()}.tmp`;
    await writeFile(temp, JSON.stringify({ content, revision: saved.revision + 1 }, null, 2), {
      mode: 0o600,
    });
    await rename(temp, localPath);
    return saved.revision + 1;
  });
  writeQueue = operation.catch(() => {});
  return operation;
}
export async function getPortfolio() {
  let saved: Saved;
  let storageError = false;
  try {
    saved = await readSaved();
  } catch {
    saved = { content: structuredClone(defaults), revision: 0 };
    storageError = true;
  }
  let remote: Awaited<ReturnType<typeof cachedGithubProjects>> | null = null;
  try {
    remote = await cachedGithubProjects();
  } catch {
    /* Only GitHub-verified repositories may be displayed. */
  }
  return {
    content: {
      ...saved.content,
      projects: mergeProjects(saved.content.projects, remote?.projects ?? []),
    },
    revision: saved.revision,
    sync: {
      available: Boolean(remote),
      syncedAt: remote?.syncedAt ?? null,
      metadataWarnings: remote?.metadataWarnings ?? 0,
    },
    storageError,
  };
}
