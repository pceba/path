import { readFileSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// H2 sections of the v7 home (logo wall, industries, tools) on the dev preview page, which only
// exists under `next dev` (port 3100 in playwright.config.ts; DEV_URL points elsewhere).
const DEV_URL = process.env.DEV_URL ?? "http://localhost:3100";
test.skip(!!process.env.BASE_URL && !process.env.DEV_URL, "dev-only route");
test.use({ baseURL: DEV_URL });

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const FIRMS = (
  readFileSync(path.join(__dirname, "..", "config", "logos.yaml"), "utf8").match(/^ {2}- id:/gm) ??
  []
).length;

async function open(page: Page, theme: "light" | "dark" = "light") {
  await page.addInitScript((t) => {
    if (t === "dark") localStorage.setItem("theme", "dark");
  }, theme);
  await page.goto("/dev/home-v7");
}

const wall = (page: Page) => page.getByRole("region", { name: "Empresas que analizan las guías" });

test.describe("logo wall", () => {
  test("every firm once for assistive tech, linked to its guide page", async ({ page }) => {
    await open(page);
    const links = wall(page).getByRole("link");
    expect(FIRMS).toBeGreaterThan(10);
    await expect(links).toHaveCount(FIRMS);
    for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")))) {
      expect(href).toMatch(/^\/industrias\/[a-z-]+\/empresas$/);
    }
    await expect(links.first()).toHaveAccessibleName(/\S/);
    // The loop copy is hidden and out of the tab order.
    const copies = page.locator("[data-copy] a");
    await expect(copies).toHaveCount(FIRMS);
    for (const t of await copies.evaluateAll((as) => as.map((a) => a.getAttribute("tabindex")))) {
      expect(t).toBe("-1");
    }
    // Logos are local files painted by a CSS mask: nothing loads from another origin.
    const masks = await page
      .locator("[data-copy]")
      .first()
      .evaluate((ul) =>
        [...ul.querySelectorAll("span[aria-hidden]")].map((s) => getComputedStyle(s).maskImage),
      );
    for (const m of masks) expect(m).toMatch(/url\(".*\/logos\/[a-z]+\.svg"\)/);
  });

  test("moves, pauses on hover, stops with the checkbox and on keyboard focus", async ({
    page,
  }, info) => {
    await open(page);
    const track = page.locator("[data-copy]").first().locator("..");
    await expect(track).toHaveCSS("animation-name", /marquee/);
    if (info.project.name === "desktop") {
      // The row is still while its track moves: hover the row, not a moving logo.
      await track.locator("..").hover();
      await expect(track).toHaveCSS("animation-play-state", "paused");
      await page.mouse.move(0, 0);
    }
    // Centre the checkbox first: at 375 px the bottom bar slides back in on scroll and can take a
    // click aimed at the bottom edge of the viewport.
    await page
      .getByLabel("Detener el movimiento")
      .evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(400);
    await page.getByLabel("Detener el movimiento").check();
    await expect(track).toHaveCSS("animation-name", "none");
    await expect(page.locator("[data-copy]").first()).toBeHidden();
    await page.getByLabel("Detener el movimiento").uncheck();
    await expect(track).toHaveCSS("animation-name", /marquee/);

    // Tab into the logos: the rows turn static so the focused logo is on screen.
    await page.getByLabel("Detener el movimiento").focus();
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toHaveAttribute("href", /^\/industrias\//);
    await expect(track).toHaveCSS("animation-name", "none");
    await expect(focused).toBeInViewport();
  });

  test("static under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    const track = page.locator("[data-copy]").first().locator("..");
    await expect(track).toHaveCSS("animation-name", "none");
    await expect(page.locator("[data-copy]").first()).toBeHidden();
    await expect(page.getByLabel("Detener el movimiento")).toBeHidden();
  });
});

test("industries: a featured guide with a photo, who hires and when", async ({ page }) => {
  await open(page);
  const section = page.getByRole("region", { name: "Una guía para cada puerta de entrada" });
  const featured = section.getByRole("article");
  await expect(featured.getByRole("heading", { level: 3 })).toHaveText("Consultoría");
  await expect(featured.getByRole("link", { name: "Leer la guía" })).toHaveAttribute(
    "href",
    "/industrias/consultoria",
  );
  await expect(section.getByText("Quién contrata", { exact: true })).toHaveCount(3);
  await expect(section.getByText("Cuándo", { exact: true })).toHaveCount(3);
  // Photos come through next/image from public/photos, with real alt text, and actually load.
  const photos = section.locator("img");
  await expect(photos).toHaveCount(3);
  for (const img of await photos.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveAttribute("alt", /\S{10,}/);
    await expect(img).toHaveAttribute("src", /\/_next\/image\?url=%2F_next%2Fstatic%2Fmedia%2F/);
    await expect
      .poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0);
  }
  // Guides in preparation keep their cover art and link to their hub.
  await expect(section.getByRole("heading", { name: "En preparación" })).toBeVisible();
  await expect(section.locator('a[href="/industrias/private-equity"]')).toBeVisible();
});

test.describe("tools", () => {
  test("vertical tabs work with the keyboard and show a real screenshot", async ({ page }) => {
    await open(page);
    const list = page.getByRole("tablist", { name: "Herramientas" });
    await expect(list).toHaveAttribute("aria-orientation", "vertical");
    const tabs = list.getByRole("tab");
    await expect(tabs).toHaveCount(6);
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");

    await tabs.first().focus();
    await page.keyboard.press("ArrowDown");
    await expect(tabs.nth(1)).toBeFocused();
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("End");
    await expect(tabs.last()).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowDown");
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowUp");
    await expect(tabs.last()).toHaveAttribute("aria-selected", "true");

    await tabs.nth(2).click();
    const panel = page.getByRole("tabpanel");
    await expect(panel).toHaveCount(1);
    await expect(panel.getByRole("link", { name: "Abrir Candidaturas" })).toHaveAttribute(
      "href",
      "/candidaturas",
    );
    const shot = panel.locator("img:visible");
    await expect(shot).toHaveCount(1);
    await expect(shot).toHaveAttribute("src", /candidaturas-light\.jpg/);
    await expect
      .poll(() => shot.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0);
  });

  test("the dark theme shows the dark screenshot", async ({ page }) => {
    await open(page, "dark");
    const shot = page.getByRole("tabpanel").locator("img:visible");
    await expect(shot).toHaveCount(1);
    await expect(shot).toHaveAttribute("src", /encaje-dark\.jpg/);
  });
});

test("no horizontal scroll", async ({ page }) => {
  await open(page);
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
});

for (const theme of ["light", "dark"] as const) {
  test(`axe: H2 sections, ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await open(page, theme);
    // Moving content cannot be measured reliably; check the static layout and the moving one.
    for (const stopped of [false, true]) {
      if (stopped) await page.getByLabel("Detener el movimiento").check();
      const results = await new AxeBuilder({ page }).include("main").withTags(TAGS).analyze();
      expect(results.violations, `${theme}${stopped ? " stopped" : ""}`).toEqual([]);
    }
  });
}
