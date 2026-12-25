import "./setup-admin.mjs";

if (process.exitCode) process.exit(process.exitCode);

// Use the same Firebase app and database as the login route. No emails or writes.
const { database, firebaseAuth, publicSignupDisabled } = await import("../src/lib/firebase.ts");
const timeout = setTimeout(() => {
  console.error("Firebase timed out. Check your network and service account permissions.");
  process.exit(1);
}, 30000);
let step = "Firebase initialization";
try {
  const db = database();
  console.log("Firestore database ID:", db.databaseId);
  step = "Firebase Authentication settings";
  if (!(await publicSignupDisabled())) {
    console.error(
      "Disable public account creation in Firebase Authentication > Settings > User actions.",
    );
    process.exitCode = 1;
  } else {
    console.log("Firebase Authentication confirms public registration is disabled.");
  }
  step = "Firebase Authentication user lookup";
  const auth = firebaseAuth();
  let pageToken;
  let hasAccount = false;
  do {
    const page = await auth.listUsers(100, pageToken);
    hasAccount = page.users.some((user) => user.email && !user.disabled);
    pageToken = page.pageToken;
  } while (!hasAccount && pageToken);
  if (!hasAccount) {
    console.error("Add an enabled account under Firebase Authentication > Users.");
    process.exitCode = 1;
  } else {
    console.log("At least one enabled email account exists.");
  }
  step = "Firestore document read";
  const saved = await db.doc("portfolio/content").get();
  console.log(
    saved.exists
      ? "Saved portfolio found."
      : "Firestore is reachable. Your first save will create the portfolio document.",
  );
} catch (error) {
  // SDK errors can include URLs or credentials. Only display known diagnostic codes.
  const code = String(error?.cause?.code || error?.code || "");
  const network = [
    "ENOTFOUND",
    "EAI_AGAIN",
    "ETIMEDOUT",
    "ECONNREFUSED",
    "ECONNRESET",
    "ENETUNREACH",
  ];
  const hint = network.includes(code)
    ? "Check your DNS and internet connection (" + code + ")."
    : "Check the service account, permissions and database ID.";
  console.error(step + " failed. " + hint);
  process.exitCode = 1;
} finally {
  clearTimeout(timeout);
}
