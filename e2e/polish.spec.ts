import { expect, test } from "@playwright/test";

test("announcement: shown on a landing, dismissible, stays dismissed without a flash", async ({
  page,
}) => {
  await page.goto("/");
  const banner = page.getByRole("complementary", { name: "Aviso destacado" });
  await expect(banner).toBeVisible();
  const link = banner.getByRole("link", { name: /Tracker de candidaturas/ });
  await expect(link).toBeVisible();
  await banner.getByRole("button", { name: "Cerrar el aviso" }).click();
  await expect(banner).toHaveCount(0);
  await expect(link).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("path.announcement.v1"))).toContain(
    "tracker",
  );
  await page.reload();
  await expect(banner).toBeHidden();
  await expect(page.getByRole("button", { name: "Cerrar el aviso" })).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("data-announcement", "off");
});

test("announcement: corrupt storage shows it again instead of breaking", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("path.announcement.v1", "{{not json"));
  await page.goto("/");
  await expect(page.getByRole("complementary", { name: "Aviso destacado" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cerrar el aviso" })).toBeVisible();
});

test("announcement never pushes a tool's h1 on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/candidaturas");
  await expect(page.getByRole("complementary", { name: "Aviso destacado" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Cerrar el aviso" })).toBeHidden();
  const top = await page.getByRole("heading", { level: 1 }).first().boundingBox();
  await page.evaluate(() =>
    localStorage.setItem("path.announcement.v1", '{"dismissed":["tracker"]}'),
  );
  await page.reload();
  const topDismissed = await page.getByRole("heading", { level: 1 }).first().boundingBox();
  expect(Math.abs((top?.y ?? 0) - (topDismissed?.y ?? 1))).toBeLessThan(1);
});

test("the command palette is fetched on first open, not with the page", async ({ page }) => {
  const scripts: string[] = [];
  page.on("request", (r) => {
    if (r.resourceType() === "script") scripts.push(r.url());
  });
  await page.goto("/ofertas");
  await page.waitForLoadState("networkidle");
  const before = scripts.length;
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox")).toBeVisible();
  await page.getByRole("combobox").fill("encaje");
  await expect(page.getByRole("option").first()).toBeVisible();
  expect(scripts.length).toBeGreaterThan(before);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("combobox")).toBeHidden();
});

test("PageHeader sizes follow the page type: listings and tools match", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const sizes: Record<string, string> = {};
  for (const path of ["/ofertas", "/recursos", "/preparacion", "/candidaturas", "/calendario"]) {
    await page.goto(path);
    sizes[path] = await page
      .getByRole("heading", { level: 1 })
      .first()
      .evaluate((h) => getComputedStyle(h).fontSize);
  }
  expect(new Set(Object.values(sizes)).size, JSON.stringify(sizes)).toBe(1);
});
