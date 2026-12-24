import { randomBytes, scryptSync } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
const file = new URL("../.env.local", import.meta.url);
let existing = "";
try {
  existing = await readFile(file, "utf8");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
if (/^ADMIN_PASSWORD_HASH=.+/m.test(existing)) {
  if (!process.stdin.isTTY) {
    console.error("Admin credentials already exist. Run this interactively to rotate them.");
    process.exit(1);
  }
  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await prompt.question(
    "Replace existing admin credentials and invalidate current sessions? [y/N] ",
  );
  prompt.close();
  if (answer.toLowerCase() !== "y") process.exit(0);
}
const password = randomBytes(20).toString("base64url");
const salt = randomBytes(32).toString("hex");
const values = {
  ADMIN_USERNAME: "admin",
  ADMIN_PASSWORD_HASH: `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`,
  SESSION_SECRET: randomBytes(48).toString("hex"),
};
for (const [key, value] of Object.entries(values)) {
  const pattern = new RegExp(`^${key}=.*$`, "m");
  existing = pattern.test(existing)
    ? existing.replace(pattern, () => `${key}=${value}`)
    : `${existing.trimEnd()}\n${key}=${value}\n`;
}
if (!/^APP_URL=/m.test(existing)) existing += "APP_URL=http://localhost:3000\n";
await writeFile(file, existing.trimStart(), { mode: 0o600 });
console.log(
  `\nAdmin configured. Username: admin\nOne-time password: ${password}\n\nStore this password in your password manager. Restart the dev server, then open /admin.\nOnly the salted hash is saved in .env.local. Never commit that file.\nFor Vercel, copy the environment values into your project's Environment Variables and set APP_URL to your HTTPS domain.`,
);
