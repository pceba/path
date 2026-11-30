import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// `/dev/home-v7` is not served in production, so this runs against `next dev` (playwright.config.ts
// starts one on 3100). A session with its own dev server sets DEV_URL; against a deployed
// BASE_URL with no DEV_URL the spec is skipped.
const DEV_URL = process.env.DEV_URL ?? "http://localhost:3100";
test.skip(!!process.env.BASE_URL && !process.env.DEV_URL, "dev-only route");
test.use({ baseURL: DEV_URL });

const PATH = "/dev/home-v7";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const activeWord = (page: Page) =>
  page.getByTestId("hero-rotator").locator("[data-active]").textContent();

test.describe("hero headline", () => {
  test("accessible name is the full sentence with the first industry", async ({ page }) => {
    await page.goto(PATH);
    await expect(
      page.getByRole("heading", { level: 1, name: "Quiero centrar mi carrera en consultoría" }),
    ).toBeVisible();
    await expect(page.getByTestId("hero-rotator")).toHaveAttribute("aria-hidden", "true");
    // All six industries are in the stack, one visible at a time.
    await expect(page.getByTestId("hero-rotator").locator("span")).toHaveCount(6);
  });

  test("rotates, pauses on hover and from the pause control", async ({ page }) => {
    await page.goto(PATH);
    await page.mouse.move(1, 1);
    const pause = page.getByRole("button", { name: "Pausar el titular" });
    await expect(pause).toBeVisible();
    expect(await activeWord(page)).toBe("consultoría");
    await expect.poll(() => activeWord(page), { timeout: 4000 }).not.toBe("consultoría");

    // Hover anywhere in the hero holds the current word.
    await page.getByRole("heading", { level: 1 }).hover();
    const held = await activeWord(page);
    await page.waitForTimeout(3000);
    expect(await activeWord(page)).toBe(held);

    // The control stops it for good, also once the pointer leaves.
    await pause.click();
    await expect(page.getByRole("button", { name: "Reanudar el titular" })).toBeVisible();
    await page.mouse.move(1, 1);
    await page.locator("body").focus();
    const stopped = await activeWord(page);
    await page.waitForTimeout(3000);
    expect(await activeWord(page)).toBe(stopped);
  });

  test("does not rotate under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(PATH);
    await page.mouse.move(1, 1);
    await page.waitForTimeout(3000);
    expect(await activeWord(page)).toBe("consultoría");
    await expect(page.getByRole("button", { name: /el titular/ })).toHaveCount(0);
  });
});

test("four entry tiles link to their pages", async ({ page }) => {
  await page.goto(PATH);
  const nav = page.getByRole("navigation", { name: "Por dónde empezar" });
  const tiles: [RegExp, string][] = [
    [/^Industrias/, "/industrias"],
    [/^Mi encaje/, "/encaje"],
    [/^Procesos de selección/, "/preparacion"],
    [/^Eventos cerca de mí/, "/calendario"],
  ];
  await expect(nav.getByRole("link")).toHaveCount(4);
  for (const [name, href] of tiles) {
    await expect(nav.getByRole("link", { name })).toHaveAttribute("href", href);
  }
  // Keyboard: the first tile is reachable and shows a focus ring.
  await nav.getByRole("link", { name: /^Industrias/ }).focus();
  const outline = await nav
    .getByRole("link", { name: /^Industrias/ })
    .evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe("none");
});

test("route has six stops, each with a link to the real page", async ({ page }) => {
  await page.goto(PATH);
  const route = page.getByRole("region", { name: "De tu primer paso a tu primera candidatura" });
  await expect(route.getByRole("listitem")).toHaveCount(6);
  const links: [string, string][] = [
    ["Ver las industrias", "/industrias"],
    ["Abrir las guías", "/preparacion"],
    ["Ver el calendario", "/calendario"],
    ["Probar Encaje", "/encaje"],
    ["Abrir Candidaturas", "/candidaturas"],
    ["Practicar una entrevista", "/practica"],
  ];
  for (const [name, href] of links) {
    await expect(route.getByRole("link", { name })).toHaveAttribute("href", href);
  }
});

test("no horizontal scroll", async ({ page }) => {
  await page.goto(PATH);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

for (const theme of ["light", "dark"] as const) {
  test(`axe ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.addInitScript((t) => {
      try {
        if (t === "dark") localStorage.setItem("theme", "dark");
        else localStorage.removeItem("theme");
      } catch {}
    }, theme);
    await page.goto(PATH);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(600);
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const summary = violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ")),
    }));
    expect(summary, `axe violations on ${PATH} (${theme})`).toEqual([]);
  });
}
