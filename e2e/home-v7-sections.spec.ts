import { readFileSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { INDUSTRIES } from "../content/catalog";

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

async function open(page: Page) {
  await page.goto("/dev/home-v7");
}

const wall = (page: Page) => page.getByRole("region", { name: "Empresas que analizan las guías" });

test.describe("logo wall", () => {
  test("every firm once for assistive tech, in four rows, with no links", async ({ page }) => {
    await open(page);
    expect(FIRMS).toBe(16);
    await expect(wall(page).getByRole("link")).toHaveCount(0);
    await expect(wall(page).getByRole("checkbox")).toHaveCount(0);
    await expect(wall(page).getByText("Detener el movimiento")).toHaveCount(0);
    // Only the first row is exposed; the other rows and the loop copies repeat it.
    await expect(wall(page).getByRole("listitem")).toHaveCount(FIRMS);
    await expect(wall(page).getByRole("listitem").first()).toHaveText(/\S/);
    const rows = page.locator("[data-copy]");
    await expect(rows).toHaveCount(4);
    // Each row holds all the firms (twice, for the loop) in its own order.
    const orders: string[] = [];
    for (let i = 0; i < 4; i++) {
      const names = await rows.nth(i).locator("li").allTextContents();
      expect(names).toHaveLength(FIRMS);
      orders.push(names.join("|"));
    }
    expect(new Set(orders).size).toBe(4);
    // Logos are local files painted by a CSS mask: nothing loads from another origin.
    const masks = await rows
      .first()
      .evaluate((ul) =>
        [...ul.querySelectorAll("span[aria-hidden]")].map((s) => getComputedStyle(s).maskImage),
      );
    for (const m of masks) expect(m).toMatch(/url\(".*\/logos\/[a-z]+\.svg"\)/);
  });

  test("rows 1 and 3 move left, 2 and 4 right; hovering pauses", async ({ page }, info) => {
    await open(page);
    const tracks = page.locator("[data-copy]").locator("..");
    await expect(tracks).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      await expect(tracks.nth(i)).toHaveCSS("animation-name", /marquee/);
      await expect(tracks.nth(i)).toHaveCSS("animation-direction", i % 2 ? "reverse" : "normal");
    }
    if (info.project.name === "desktop") {
      // The row is still while its track moves: hover the row, not a moving logo.
      await tracks.first().locator("..").hover();
      await expect(tracks.first()).toHaveCSS("animation-play-state", "paused");
    }
  });

  test("static under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    const track = page.locator("[data-copy]").first().locator("..");
    await expect(track).toHaveCSS("animation-name", "none");
    await expect(page.locator("[data-copy]").first()).toBeHidden();
    // One wrapped list is enough: the other three rows are hidden.
    await expect(wall(page).getByRole("listitem").first()).toBeVisible();
    await expect(page.locator("[data-extra]:visible")).toHaveCount(0);
  });
});

test("industries: six equal cards with photos and a label for guides in preparation", async ({
  page,
}) => {
  await open(page);
  const section = page.getByRole("region", { name: "Una guía detallada por cada industria" });
  const cards = section.getByRole("listitem");
  await expect(cards).toHaveCount(6);
  await expect(section.getByRole("article")).toHaveCount(0);
  await expect(section.getByText("Quién contrata", { exact: true })).toHaveCount(0);
  await expect(section.getByRole("heading", { name: "En preparación" })).toHaveCount(0);
  // Every card links to its hub and shares one size.
  const boxes = await cards.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    }),
  );
  expect(new Set(boxes.map((b) => b.w)).size).toBe(1);
  for (const i of INDUSTRIES) {
    await expect(section.locator(`a[href="/industrias/${i.slug}"]`)).toBeVisible();
  }
  await expect(section.getByText("En preparación", { exact: true })).toHaveCount(
    INDUSTRIES.filter((i) => i.status === "preparing").length,
  );
  // Photos come through next/image from public/photos, with real alt text, and actually load.
  const photos = section.locator("img");
  await expect(photos).toHaveCount(6);
  for (const img of await photos.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveAttribute("alt", /^.{20,}$/);
    await expect(img).toHaveAttribute("src", /\/_next\/image\?url=%2F_next%2Fstatic%2Fmedia%2F/);
    await expect
      .poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0);
  }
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
});

test("no horizontal scroll", async ({ page }) => {
  await open(page);
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(over).toBeLessThanOrEqual(0);
});

test("axe: H2 sections", async ({ page }) => {
  await open(page);
  // Moving content cannot be measured reliably; check it with the motion on and emulated off.
  for (const reducedMotion of ["no-preference", "reduce"] as const) {
    await page.emulateMedia({ reducedMotion });
    const results = await new AxeBuilder({ page }).include("main").withTags(TAGS).analyze();
    expect(results.violations, reducedMotion).toEqual([]);
  }
});
