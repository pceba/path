import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { INDUSTRIES } from "../content/catalog";

// H2 sections of the v7 home (logo wall, industries, tools) on the dev preview page, which only
// exists under `next dev` (port 3100 in playwright.config.ts; DEV_URL points elsewhere).
const DEV_URL = process.env.DEV_URL ?? "http://localhost:3100";
test.use({ baseURL: DEV_URL });
// Tests titled "home:" run on the real home (BASE_URL); the rest need the dev-only preview page.
test.beforeEach(({}, info) => {
  const onlyBuilt = !!process.env.BASE_URL && !process.env.DEV_URL;
  test.skip(onlyBuilt && !info.title.startsWith("home:"), "dev-only route");
});

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const LOGOS_YAML = readFileSync(path.join(__dirname, "..", "config", "logos.yaml"), "utf8");
const FIRMS = (LOGOS_YAML.match(/^ {2}- id:/gm) ?? []).length;
const FIRM_INDUSTRIES = new Set(
  [...LOGOS_YAML.matchAll(/^ {4}industry: "([^"]+)"/gm)].map((m) => m[1]),
);

async function open(page: Page) {
  await page.goto("/dev/home-v7");
}

const wall = (page: Page) => page.getByRole("region", { name: "Empresas que analizan las guías" });

test.describe("logo wall", () => {
  test("every firm once, in four rows with no repeats, no links", async ({ page }) => {
    await open(page);
    // Never a hard-coded count: the wall grows with the industries.
    expect(FIRMS).toBeGreaterThanOrEqual(32);
    await expect(wall(page).getByRole("link")).toHaveCount(0);
    await expect(wall(page).getByRole("checkbox")).toHaveCount(0);
    await expect(wall(page).getByText("Detener el movimiento")).toHaveCount(0);
    // Each firm is exposed once (the loop copies are hidden).
    await expect(wall(page).getByRole("listitem")).toHaveCount(FIRMS);
    await expect(wall(page).getByRole("listitem").first()).toHaveText(/\S/);
    const rows = page.locator("[data-copy]");
    await expect(rows).toHaveCount(4);
    // The firms are dealt among the rows: none twice in a row, none in two rows.
    const all: string[] = [];
    for (let i = 0; i < 4; i++) {
      const names = await rows.nth(i).locator("li").allTextContents();
      expect(names.length).toBeGreaterThanOrEqual(8);
      expect(new Set(names).size, `row ${i + 1} repeats a firm`).toBe(names.length);
      all.push(...names);
    }
    expect(all).toHaveLength(FIRMS);
    expect(new Set(all).size, "a firm is in two rows").toBe(FIRMS);
    // Logos are local files painted by a CSS mask: nothing loads from another origin.
    const masks = await rows
      .first()
      .evaluate((ul) =>
        [...ul.querySelectorAll("span[aria-hidden]")].map((s) => getComputedStyle(s).maskImage),
      );
    for (const m of masks) expect(m).toMatch(/url\(".*\/logos\/[a-z]+\.svg"\)/);
  });

  test("every industry has firms on the wall", async () => {
    for (const i of INDUSTRIES) expect(FIRM_INDUSTRIES, i.slug).toContain(i.slug);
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
    // Each firm is in one row only, so all four rows stay, as static wrapped lists.
    await expect(wall(page).getByRole("listitem").first()).toBeVisible();
    await expect(page.locator("[data-extra]:visible")).toHaveCount(3);
  });
});

const route = (page: Page) =>
  page.getByRole("region", { name: "Desde el primer paso hasta la oferta" });

test.describe("route", () => {
  test("five steps, in order, each with a link to its page", async ({ page }) => {
    await open(page);
    const steps = route(page).getByRole("listitem");
    await expect(steps).toHaveCount(5);
    const titles = [
      "Encuentra tu industria",
      "Prepárate para los procesos",
      "Eventos y networking",
      "Aplica y sigue tus candidaturas",
      "Recibe tu oferta",
    ];
    const hrefs = ["/industrias", "/preparacion", "/eventos", "/candidaturas", "/cuenta"];
    for (let i = 0; i < 5; i++) {
      await expect(steps.nth(i).getByRole("heading")).toHaveText(titles[i]!);
      await expect(steps.nth(i).getByRole("link")).toHaveAttribute("href", hrefs[i]!);
      // One line of text each, no count of industries.
      await expect(steps.nth(i).locator("p")).toHaveCount(1);
    }
    // No step names a number of industries.
    expect(await route(page).innerText()).not.toMatch(/\b(seis|6)\b/i);
  });

  test("wide: five stops on a wave, one per column, markers on the line", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page);
    const box = await route(page).evaluate((el) => {
      const stops = [...el.querySelectorAll("ol > li")] as HTMLElement[];
      return stops.map((li) => {
        const r = li.getBoundingClientRect();
        const m = li.querySelector("span[aria-hidden]")!.getBoundingClientRect();
        return { left: Math.round(r.left), width: Math.round(r.width), marker: Math.round(m.left) };
      });
    });
    expect(box).toHaveLength(5);
    // Equal columns, and each marker at the start of its column (where the wave puts its stop).
    expect(new Set(box.map((b) => b.width)).size).toBeLessThanOrEqual(2);
    for (const b of box) expect(Math.abs(b.marker - b.left)).toBeLessThanOrEqual(2);
  });
});

test.describe("home on the built site", () => {
  test.use({ baseURL: process.env.BASE_URL ?? "http://localhost:3000" });

  test("home: the route heading sits about one section below the logo wall", async ({
    page,
  }, info) => {
    await page.goto("/");
    const m = await page.evaluate(() => {
      const wallEl = document.querySelector("#empresas-titulo")!.closest("section")!;
      const h = document.querySelector("#ruta-titulo")!;
      const section = parseFloat(getComputedStyle(h.closest("section")!).marginTop);
      return {
        gap: h.getBoundingClientRect().top - wallEl.getBoundingClientRect().bottom,
        section,
      };
    });
    // Was about 200 px at 1280 (a section of margin plus a section of band padding); the route
    // section now pulls up by most of the band padding. The limits follow --space-section (56 to 112 px).
    expect(m.section).toBeLessThan(0);
    const limit = info.project.name === "desktop" ? 150 : 120;
    expect(m.gap).toBeGreaterThan(40);
    expect(m.gap).toBeLessThan(limit);
  });

  test("home: wall and route are on the page, five steps", async ({ page }) => {
    await page.goto("/");
    await expect(route(page).getByRole("listitem")).toHaveCount(5);
    await expect(wall(page).getByRole("listitem")).toHaveCount(FIRMS);
    // The wall has no repeats in a row on the real page either.
    const rows = page.locator("[data-copy]");
    for (let i = 0; i < 4; i++) {
      const names = await rows.nth(i).locator("li").allTextContents();
      expect(new Set(names).size).toBe(names.length);
    }
  });
});

test("industries: equal cards with photos", async ({ page }) => {
  await open(page);
  const section = page.getByRole("region", { name: "Una guía detallada por cada industria" });
  const cards = section.getByRole("listitem");
  await expect(cards).toHaveCount(INDUSTRIES.length);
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
  // Photos come through next/image from public/photos, with real alt text, and actually load.
  // A guide without a photo yet shows its cover art instead (src/components/home/industries/notes.ts).
  const withPhoto = INDUSTRIES.filter((i) =>
    ["webp", "jpg"].some((ext) => existsSync(path.join("public", "photos", `${i.slug}.${ext}`))),
  );
  const photos = section.locator("img");
  await expect(photos).toHaveCount(withPhoto.length);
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
