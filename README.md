# UB Portfolio · Next.js

A rebuild of the original portfolio for **Abhijith Krishna G**, preserving its profile sidebar, five sections, education, and achievements. Projects, descriptions, screenshots, and stacks are sourced from the current public GitHub profile. The interface uses amber and mint accents, transparent black glass, Space Grotesk headings, Inter body text, JetBrains Mono labels, matching space cursors, and a custom WebGL **Event Horizon** background.

The original site is preserved in `ub-portfolio/`. The Next.js application lives directly in this root. Exclude the original folder from your new deployment: Vercel's **Root Directory** should be this root, not `ub-portfolio`.

## Install and run later

Use Node.js 24 LTS. In this folder:

The scripts use Next.js's bundled Webpack compiler for compatibility with Windows environments that restrict Turbopack junction creation.

```powershell
npm install
npm run admin:setup
npm run dev
```

Open [the portfolio](http://localhost:3000) to preview it without Firebase. Follow [Firebase Authentication and Firestore](#firebase-authentication-and-firestore) to enable the dashboard. Projects require a verified GitHub inventory; an unavailable inventory shows an empty state instead of resurrecting old local cards. Saving other sections during an outage retains existing project display preferences.

## What you can manage

- **Profile:** identity, contact details, social links, avatar, introduction, and biography.
- **Projects:** customize titles, choose categories and ordering, feature projects, and control visibility. Descriptions, screenshots, languages, frameworks, and project URLs are read from GitHub and shown read-only in the dashboard.
- **Technologies:** names, groups, usage context, hands-on/familiar/exploring status, built-in icons, custom uploaded logos, and colors. Optional percentages are self-assessed; none are invented for the imported inventory.
- **Sections:** navigation labels, visibility and order, activities, personal facts, education, achievements, and interests.
- **Page headings:** each section's small heading, title, and description.
- **Theme:** accent color, reflection color, background intensity, and default animation state.

Changes become public when you click **Save changes**. Concurrent saves are checked against a revision number; an old browser tab cannot silently overwrite a newer edit. Hidden items remain in the dashboard. The public page does not receive hidden projects.

## GitHub projects

The server reads the current public repositories owned by **uselessbruh-stack**, including forks and archived repositories. It excludes private/disabled repositories and the account's profile README. Pagination supports up to 1,000 repositories, and the inventory refreshes every five minutes or when you select **Refresh GitHub**. Projects absent from that inventory are excluded, including legacy cards and manually saved entries. Renamed, deleted, transferred, or newly private repositories cannot be retained by old saved content.

Descriptions come directly from the GitHub repository's **About** description. A missing description stays empty. Every language reported by the GitHub Languages API is included, ordered by byte count. Recognized frameworks and major tools are added from tracked dependency manifests, including `package.json`, Python requirements/`pyproject.toml`, Flutter, Java, CMake, and .NET manifests. Cards display the full detected stack without a three-tag limit. Detection is intentionally limited to recognized manifest entries; it does not invent technologies from project names.

Screenshots are discovered from tracked PNG, JPEG, WebP, AVIF, or GIF files in the repository's default branch. Common filenames such as `preview.png`, `screenshot.png`, `portfolio.png`, `cover.png`, and numbered screenshots are recognized, along with `screenshots/`, `docs/screenshots/`, `assets/screenshots/`, and repository images referenced in the README. Logos, icons, badges, backgrounds, vendored dependencies, and unrelated images are excluded. Up to 24 detected screenshots appear in the project's gallery. Images are linked to the repository; local legacy screenshots and dashboard uploads do not override them. If no screenshot is found, the card shows its existing placeholder.

Recommended convention for every repository:

```text
docs/screenshots/preview.png
docs/screenshots/01-home.png
docs/screenshots/02-settings.png
```

Your saved title, category, ordering, featured status, and hidden status survive a refresh for repositories that still exist. The original 14 cards now supply display preferences only and are never independent sources of public projects. Changes made on GitHub are automatic; save only when you change dashboard display preferences.

Set a read-only `GITHUB_TOKEN` for reliable synchronization: language and tree discovery need extra API requests and can reach GitHub's anonymous rate limit. The token needs access to public repository metadata and contents. Successful per-repository metadata is cached for one day, with new pushes changing the cache key immediately. Partial metadata results are not cached for a day, and the dashboard reports incomplete details. The API token is sent only to `api.github.com`, never to README image hosts or the browser.

## Firebase Authentication and Firestore

Portfolio Studio has two sign-in options and no public registration. **Every enabled account in this Firebase project with valid email credentials or a verified email link can edit the site.** Keep this project dedicated to admins. Review existing accounts before enabling the dashboard.

### 1. Configure ub-portfolio-next

1. Open [Authentication](https://console.firebase.google.com/project/ub-portfolio-next/authentication/providers) and select **Get started** if prompted. Under **Sign-in method**, choose **Email/Password**, enable both **Email/Password** and **Email link (passwordless sign-in)** and save.
2. Open [Authentication settings](https://console.firebase.google.com/project/ub-portfolio-next/authentication/settings). Under **User actions**, turn off **Enable create (sign-up)** and save. The server checks the Firebase project setting before accepting sign-in. Hiding a registration form alone leaves the Firebase signup API open.
3. In the same settings, open **Authorized domains**. Add the production hostname without a scheme or path. For local testing, add `localhost` only while needed. Use the same hostname in the browser and in `APP_URL`.
4. Open [Users](https://console.firebase.google.com/project/ub-portfolio-next/authentication/users). Review the list and remove access for anyone who should not edit the portfolio. Use **Add user** to register each admin with an email and a new, unique password. Use a mailbox you control for email links. This list is separate from Google Cloud project members.
5. Open [Firestore Database](https://console.firebase.google.com/project/ub-portfolio-next/firestore). This project's Enterprise database has Firestore Native enabled and its ID is literally `default`. Use that ID without parentheses. For another project, copy the exact ID from its database details. The server uses `loginLimits` and `portfolio/content`. No manual collection creation is required. For a dedicated portfolio project, use the supplied `firestore.rules` to deny all direct client access. Review any existing rules before replacing them.

### 2. Connect your local server

1. In [Project settings > Service accounts](https://console.firebase.google.com/project/ub-portfolio-next/settings/serviceaccounts/adminsdk), choose **Firebase Admin SDK > Generate new private key > Generate key**. Prefer a private folder outside the repository. This local installation uses a Git-ignored, Vercel-excluded `.credentials/` folder. Exclude it and `.env.local` from any project archives. Never upload it to chat or commit it.
2. Edit `.env.local` next to `package.json`. Keep any unrelated settings. Use the actual file path with forward slashes and the web app's `apiKey` from [Project settings > General](https://console.firebase.google.com/project/ub-portfolio-next/settings/general). The web key and private service account have different purposes.

```dotenv
APP_URL=http://localhost:3000
FIREBASE_PROJECT_ID=ub-portfolio-next
FIRESTORE_DATABASE_ID=default
FIREBASE_WEB_API_KEY=your-web-api-key
GOOGLE_APPLICATION_CREDENTIALS=C:/Users/YOUR_NAME/.firebase/ub-portfolio-next.json
```

3. Run `npm run admin:setup` to check the local settings. This validates the key format offline. Run `npm run admin:check` for a read-only check of the Firebase registration policy, enabled accounts, and Firestore access. Neither command creates credentials or sends emails. Restart `npm run dev` and open [Portfolio Studio](http://localhost:3000/admin).
4. Try **Password**, then log out and try **Email link**. After opening the link, enter the same address and choose **Confirm and sign in**. A link request alone never grants access. A generic request confirmation protects the user list. If the link expires or you reload the confirmation page, request another one.

### 3. Configure Vercel

In **Project > Settings > Environment Variables**, set the following values. Take `client_email` and `private_key` from the same JSON file. Preserve the complete key including its BEGIN and END lines. Actual newlines and escaped `\n` are both supported. Never prefix server credentials with `NEXT_PUBLIC_`.

```dotenv
APP_URL=https://your-portfolio-domain
FIREBASE_PROJECT_ID=ub-portfolio-next
FIRESTORE_DATABASE_ID=default
FIREBASE_WEB_API_KEY=your-web-api-key
FIREBASE_CLIENT_EMAIL=your-service-account-email
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

Redeploy after updating the variables. The server uses the email and private key pair in preference to a file path. The service account needs Firestore document access, Firebase Auth user reads, session cookie creation, and project config read access (`firebaseauth.configs.get`). If settings cannot be verified, check the project ID, service account permissions, database and public sign-up setting. Existing local content is not automatically migrated to Firestore.

## Cloudinary image uploads

Add your Cloudinary dashboard values:

```dotenv
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

Authenticated admins receive short-lived signed upload parameters. Images upload directly to Cloudinary in `ub-portfolio`, so uploads do not pass through Vercel's request-body limit. PNG, JPEG, WebP, AVIF, and GIF are supported, up to 10 MB in the picker. SVG uploads are excluded. You can also use an existing HTTPS image URL or `/assets/filename.png`. Uploads are separate from saving content; an uploaded image becomes public only after saving its URL.

## Contact form

The Contact section embeds the original Google map for Ramamurthy Nagar, Bengaluru. Its location is fixed to the original embed. Changing the profile location changes the caption only.

Choose one email delivery method. Production requests require `APP_URL` to match the site's public origin.

- **Original Formspree form**. With no Resend key, the server uses `myzpanov` from the HTML portfolio. Verify the recipient and enable email notifications for that form in Formspree. Override `FORMSPREE_FORM_ID` for another form, or set it to an empty string to disable Formspree.
- **Direct email via Resend**. Set `RESEND_API_KEY` and `CONTACT_FROM_EMAIL` to a server key and a verified sender address. By default, messages go to the saved profile email. Set `CONTACT_TO_EMAIL` for a separate fixed inbox. The visitor's email is the reply address. Use a plain address without a display name for each setting.

Messages include name, reply address, and complete message. The API checks the origin, validates input, ignores a filled bot trap, and uses only one provider. A successful response indicates provider acceptance. Check the configured inbox to confirm live delivery. Failed submissions retain the draft and offer a direct email link.

## Deploy to Vercel

1. Put this root's Next.js files into the Git repository that Vercel builds. The preserved `ub-portfolio/.git` is the old nested checkout; the parent currently has no Git history. Do not commit a nested `.git` folder into a new repository.
2. Use the **Next.js** preset, Node.js **24.x**, build command `npm run build`, and the root folder containing `package.json`.
3. Set the Firebase server variables described above in Vercel. Check that the production domain is authorized in Firebase Authentication.
4. Set `APP_URL=https://your-portfolio-domain` to the exact public origin without a path. Use the same domain to sign in. Configure Firebase, Cloudinary and your chosen email provider as described above. For a separate preview domain, configure its own `APP_URL` and credentials in Vercel's Preview environment.
5. Deploy. Open `/admin`, sign in, verify the connection statuses, and save your content.

The server exchanges credentials with Firebase Authentication and verifies the returned identity against the existing account. Firebase session cookies are HttpOnly, SameSite Strict, Secure in production and valid for eight hours. Protected endpoints check revocation and account status. Mutations require a matching request origin. Each 15-minute window allows five email requests, ten password submissions and ten link confirmations across this site. The former local password and session settings are ignored.

## Checks

Current verification includes tests for Firebase sign-in with mocked responses, account restrictions, strict GitHub inventory membership, authoritative metadata, pagination, multi-language stacks, screenshot discovery, token handling, and display preferences. Full browser tests were previously blocked by this execution environment's local connection and browser IPC restrictions. Live GitHub profile inspection was also unavailable here, so repository discovery is verified against fixtures; test your account after deployment. Firebase writes, Cloudinary uploads, and Formspree delivery need your live service configuration to verify.

These commands do not send contact messages or modify cloud content:

```powershell
npm run test:core
npm test
npm run typecheck
npm run lint
npm run build
npx playwright install chromium
npm run test:browser
```

`test:core` uses Node's built-in runner and needs no npm dependencies. The other checks require installation. Browser tests cover mobile/desktop navigation, filtering, keyboard dismissal, form validation, and protected endpoints. Do a signed-in acceptance check after adding your own service credentials: login, edit/save/reload, upload a screenshot, refresh GitHub, and log out. Third-party persistence, uploads, and message delivery need live credentials to verify.

For an already running server on another port, set `PLAYWRIGHT_BASE_URL` to its URL. To use an installed Edge browser without downloading Chromium, set `PLAYWRIGHT_CHANNEL=msedge` before running the browser tests.

## Background

Krish greets visitors on each full reload, even if the browser restores an earlier scroll position. A spinning black hole opens and the panels emerge from its center. Use **Skip intro** or Escape to leave early. The footer replays the entrance. Reduced motion and disabled background animation skip it automatically. A canvas layer animates two cruisers exchanging fire and a passing UFO. Explore sky reveals the entire scene. Pause sky stops both the fleet and the WebGL background.

Event Horizon is a full-screen GPU scene with a black hole, curved light paths, a volumetric rotating accretion disk, a photon ring, layered twinkling stars, dust clouds, intermittent shooting stars, and original procedurally shaded alien planets. No Solar System planet maps or imagery are used. Mouse movement and page scrolling create depth and parallax. Translucent panel backgrounds and lighter blur keep the scene visible while text remains fully opaque.

The renderer caps pixel density and animation rate, pauses in hidden tabs, respects reduced motion, recovers after WebGL context loss, and has rendered desktop and portrait fallbacks. Pausing preserves the animation's position. Fine-pointer devices get themed native cursors, an orbit reticle, hover feedback, and a small particle trail. Touch devices keep their normal interaction, and reduced motion removes trails and orbit animation.

Both previous default palettes upgrade to amber and mint on read. The Explore sky button reveals six fictional worlds and a moon. Click or tap to launch meteors and press Escape or Return to portfolio to leave. Select the illustrated planet in each section to cycle worlds. Custom palette choices remain editable in the dashboard. This migration does not rewrite your stored file or database until you save.

## Updated skills inventory

The supplied inventory contains **129 skills and tools in 14 groups**. The 11 core languages are Python, JavaScript, TypeScript, C++, C#, Java, R, Perl, HTML5, CSS3, and SQL. About shows an interactive language grid with usage notes and links to matching public GitHub repositories. Skills also lists them in the first group. Skills can be searched and filtered by category or experience.

The About focus cards now highlight Full-Stack Development, AI/ML/NLP, Desktop Applications, and Scientific Computing. The original seeded focus cards upgrade automatically; custom section content is preserved.

Rust, Tauri, PostgreSQL, AWS, Kubernetes, Apache Kafka, Elasticsearch, and Pop!\_OS are explicitly marked **Exploring**. Architecture concepts and preparation-level knowledge are distinguished from hands-on tools. TrOCR and Sentence-BERT preserve their exact model identifiers in their usage descriptions. Unconfirmed Postman experience is excluded from the imported inventory. No numeric proficiency ratings are supplied by default.

An old automatically seeded skills list upgrades to this inventory while preserving matching custom logos and separately added skills. A fully custom dashboard inventory is preserved. Skill icons come from an explicit tree-shakeable brand collection plus neutral concept icons; the app does not fetch decorative logos from unrelated websites.

## Main files

| Path                                  | Purpose                                                         |
| ------------------------------------- | --------------------------------------------------------------- |
| `src/components/Portfolio.tsx`        | Public portfolio and interactive sections                       |
| `src/components/Admin.tsx`            | Portfolio Studio and editors                                    |
| `src/components/CosmicBackground.tsx` | Space scene rendering lifecycle                                 |
| `src/components/space-shaders.ts`     | Black hole, alien worlds, starfield, and meteor shaders         |
| `src/components/CosmicCursor.tsx`     | Native space cursors, orbit reticle, and trails                 |
| `src/app/globals.css`                 | Public and studio responsive styles                             |
| `src/data/`                           | Migrated default content, projects, and technologies            |
| `src/lib/`                            | Validation, GitHub merge, storage, authentication, HTTP helpers |
| `src/app/api/`                        | Protected admin endpoints, login/logout, and contact form       |
| `scripts/setup-admin.mjs`             | Local Firebase configuration check                                     |
| `.env.example`                        | Environment-variable template                                   |

External APIs: [GitHub REST](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user), [Firebase Admin](https://firebase.google.com/docs/admin/setup), [Cloudinary uploads](https://cloudinary.com/documentation/upload_images), [Next.js route handlers](https://nextjs.org/docs/app/getting-started/route-handlers).
