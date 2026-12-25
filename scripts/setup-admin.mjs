import { existsSync, readFileSync } from "node:fs";
import { createPrivateKey } from "node:crypto";
import { isAbsolute } from "node:path";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const env = process.env;
const issues = [];
if (!env.FIREBASE_WEB_API_KEY?.trim()) issues.push("Set FIREBASE_WEB_API_KEY.");
if (!env.FIREBASE_CLIENT_EMAIL || !env.FIREBASE_PRIVATE_KEY) {
  const file = env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!file || !isAbsolute(file) || !existsSync(file)) {
    issues.push(
      "Set GOOGLE_APPLICATION_CREDENTIALS to your service account file outside this repo, or set FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY.",
    );
  } else {
    try {
      const account = JSON.parse(readFileSync(file, "utf8"));
      if (
        account.type !== "service_account" ||
        !account.client_email ||
        account.project_id !== (env.FIREBASE_PROJECT_ID || "ub-portfolio-next")
      )
        issues.push("Use a Firebase service account belonging to the configured project.");
      createPrivateKey(account.private_key);
    } catch {
      issues.push("The service account file or its private key could not be read.");
    }
  }
} else {
  try {
    createPrivateKey(env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"));
  } catch {
    issues.push("Check the format of FIREBASE_PRIVATE_KEY.");
  }
}
const url = URL.parse(env.APP_URL || "");
if (!url || !["https:", "http:"].includes(url.protocol) || url.origin !== env.APP_URL)
  issues.push("Set APP_URL to the exact site origin without a trailing slash.");
if (issues.length) {
  console.error(issues.join("\n"));
  process.exitCode = 1;
} else {
  console.log(
    "Local Firebase settings and key format passed. Run npm run admin:check for live checks.",
  );
}
