import "server-only";
import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { signupDisabled } from "./firebase-login";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const projectId = process.env.FIREBASE_PROJECT_ID || "ub-portfolio-next";
// This project's named Enterprise database has no parentheses in its ID.
const databaseId =
  process.env.FIRESTORE_DATABASE_ID?.trim() ||
  (projectId === "ub-portfolio-next" ? "default" : "(default)");

export function firebaseConfigured() {
  return Boolean(
    process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      (process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY),
  );
}

function firebaseApp() {
  if (!firebaseConfigured()) throw new Error("Firebase is not configured");
  const app =
    getApps().find((app) => app.name === "portfolio") ??
    initializeApp(
      {
        projectId,
        credential:
          process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY
            ? cert({
                projectId,
                clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
                privateKey: process.env.FIREBASE_PRIVATE_KEY!.replace(/\\n/g, "\n"),
              })
            : applicationDefault(),
      },
      "portfolio",
    );
  return app;
}

export function database() {
  return getFirestore(firebaseApp(), databaseId);
}
export function firebaseAuth() {
  return getAuth(firebaseApp());
}

// Every Firebase account can edit the portfolio. Public registration must be off,
// including registration through clients other than this website.
export async function publicSignupDisabled() {
  const credential = firebaseApp().options.credential;
  if (!credential) return false;
  const token = await credential.getAccessToken();
  return signupDisabled(projectId, token.access_token);
}
