import { expect, test } from "@playwright/test";

/**
 * U3 motion system: everything is progressive. Content is visible without JavaScript, reduced
 * motion collapses durations, and a count-up always ends on the value the server rendered.
 */

// `/dev/ui` is 404 in production, so the tests that use it run against `next dev` (DEV_URL).
const DEV_URL = process.env.DEV_URL ?? "http://localhost:3100";

test("reduced motion collapses every duration token and disables the page transition", async ({
  page,
}) => {
  test.skip(!!process.env.BASE_URL && !process.env.DEV_URL, "dev-only route");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`${DEV_URL}/dev/ui`);
  const ms = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return ["--dur-fast", "--dur-base", "--dur-slow"].map((n) => {
      const v = root.getPropertyValue(n).trim();
      return v.endsWith("ms") ? parseFloat(v) : parseFloat(v) * 1000;
    });
  });
  for (const v of ms) expect(v).toBeLessThan(1);

  // Nothing is held back for a reveal and no press physics apply.
  await expect(page.locator('[data-reveal="out"], [data-reveal-stagger="out"]')).toHaveCount(0);
  const button = page.getByRole("button").first();
  const duration = await button.evaluate((el) => getComputedStyle(el).transitionDuration);
  for (const d of duration.split(","))
    expect(parseFloat(d) * (d.includes("ms") ? 1 : 1000)).toBeLessThan(1);
});

test("content is fully visible without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator('[data-reveal="out"], [data-reveal-stagger="out"]')).toHaveCount(0);
  const hidden = await page
    .locator("main > *, main section")
    .evaluateAll((els) => els.filter((el) => getComputedStyle(el).opacity === "0").length);
  expect(hidden).toBe(0);
  await context.close();
});

test("a count-up ends on the server-rendered value", async ({ page, request }) => {
  test.skip(!!process.env.BASE_URL && !process.env.DEV_URL, "dev-only route");
  const html = await (await request.get(`${DEV_URL}/dev/ui`)).text();
  expect(html).toContain("24 %");

  await page.goto(`${DEV_URL}/dev/ui`);
  const stat = page.locator("figure p span[aria-live='off']", { hasText: /^\d+ %$/ });
  await stat.scrollIntoViewIfNeeded();
  await expect(stat).toHaveText("24 %", { timeout: 4000 });
  // Stays put afterwards: the tween runs once.
  await page.waitForTimeout(300);
  await expect(stat).toHaveText("24 %");
});

test("a toast exits and is removed", async ({ page }) => {
  await page.goto("/industrias/banca-de-inversion");
  await page.getByRole("button", { name: "Copiar enlace" }).first().click();
  const region = page.getByRole("region", { name: "Avisos" });
  await expect(region.locator("> div")).toHaveCount(1);
  await region.getByRole("button", { name: "Cerrar aviso" }).click();
  await expect(region.locator("> div")).toHaveCount(0);
});
