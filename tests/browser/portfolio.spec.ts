import { test, expect } from "@playwright/test";
test.use({ reducedMotion: "reduce" });
test("portfolio navigation, project search, and modal keyboard behavior", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Abhijith Krishna G");
  await page.getByRole("button", { name: "Projects", exact: true }).click();
  const cards = page.locator(".project-title");
  test.skip(
    (await cards.count()) === 0,
    "A live GitHub inventory is required for project interaction checks.",
  );
  const title = (await cards.first().innerText()).trim();
  await page.getByRole("textbox", { name: "Search projects" }).fill(title);
  await page.locator(".project-image").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("textbox", { name: "Search projects" }).fill("no-match-unique-571");
  await expect(page.getByText("No projects found.")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test("protected content cannot be accessed without an admin session", async ({
  request,
  baseURL,
}) => {
  const response = await request.get("/api/admin/content");
  expect(response.status()).toBe(401);
  const write = await request.put("/api/admin/content", {
    headers: { origin: new URL(baseURL!).origin },
    data: {},
  });
  expect(write.status()).toBe(401);
});
test("admin presents login and contact inputs validate before sending", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByLabel("Email", { exact: true })).toHaveAttribute("type", "email");
  await page.getByRole("button", { name: "Email link" }).click();
  await expect(page.getByRole("button", { name: "Send sign-in link" })).toBeVisible();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Password" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "password");
  await page.goto("/");
  await page.getByRole("button", { name: "Contact", exact: true }).click();
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByLabel("Your name")).toBeFocused();
});

test("sky, languages and focus area navigation work on small and large screens", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore sky" }).click();
  await expect(page.locator(".portfolio-layout")).toBeHidden();
  await page.getByRole("button", { name: "Launch shooting stars" }).click();
  await page.keyboard.press("Escape");
  await expect(page.locator(".portfolio-layout")).toBeVisible();
  await page.getByRole("button", { name: /Change planet/ }).click();
  await expect(page.locator(".orbit-illustration")).toContainText("Marea");
  await page.getByRole("button", { name: "SQL", exact: true }).click();
  await expect(page.locator(".language-detail")).toContainText("Relational queries");
  await page.getByRole("button", { name: "Explore Desktop Applications" }).click();
  await expect(page.locator(".skills-group")).toHaveCount(1);
  await expect(page.locator(".skills-group")).toContainText("Electron");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test("failed contact preserves the draft and successful delivery clears it", async ({ page }) => {
  await page.route("https://www.google.com/maps/**", (route) => route.abort());
  await page.route("**/api/contact", (route) =>
    route.fulfill({ status: 503, json: { error: "Please retry." } }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Contact", exact: true }).click();
  await expect(page.locator(".contact-map iframe")).toHaveAttribute("src", /Ramamurthy/);
  await page.getByLabel("Your name").fill("Alex Example");
  await page.getByLabel("Email address").fill("alex@example.org");
  const draft = page.getByLabel("Your message");
  await draft.fill("I'd like to collaborate.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("status")).toContainText("Please retry.");
  await expect(draft).toHaveValue("I'd like to collaborate.");
  await page.route("**/api/contact", (route) => route.fulfill({ json: { ok: true } }));
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("status")).toContainText("Message sent");
  await expect(draft).toHaveValue("");
});

test("refresh after scrolling plays Krish, the black hole, and the reveal", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const root = page.locator(".portfolio-root");
  await expect(root).toHaveAttribute("data-intro", "playing");
  await page.getByRole("button", { name: "Skip intro" }).click();
  await page.evaluate(() => window.scrollTo({ top: 500, behavior: "instant" }));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(root).toHaveAttribute("data-intro", "playing");
  await expect(page.locator(".krish-greeting")).toHaveCSS("opacity", "1");
  await page.keyboard.press("Shift");
  await page.mouse.wheel(0, 100);
  await expect(page.locator(".horizon")).toHaveCSS("opacity", "1", { timeout: 6000 });
  expect(
    await page.locator(".horizon img").evaluate((img: HTMLImageElement) => img.naturalWidth),
  ).toBeGreaterThan(0);
  await expect(root).toHaveAttribute("data-intro", "done");
  await expect(page.locator(".portfolio-layout")).toHaveCSS("opacity", "1");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("Krish greets once, skips cleanly, and the footer can replay the introduction", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const skip = page.getByRole("button", { name: "Skip intro" });
  await expect(page.locator(".krish")).toBeVisible();
  await skip.click();
  await expect(page.locator(".arrival")).toHaveCount(0);
  await page.getByRole("button", { name: "Projects", exact: true }).click();
  await expect(page.locator(".arrival")).toHaveCount(0);
  await page.getByRole("button", { name: /Replay Krish/ }).click();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(skip).toHaveCount(0);
});
