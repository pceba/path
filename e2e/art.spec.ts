import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { INDUSTRIES } from "../content/catalog";
import { ICON_NAMES } from "../src/components/icons/shapes";

/**
 * U4: the `/dev/art` gallery (served by the production build too), the covers where they are
 * used, and the OG image of an industry. Covers are deterministic SVG, icons are decorative
 * unless they carry a title, and nothing the art draws needs a network request (strict CSP).
 */

/** Every industry in the catalogue: the art must not assume how many there are. */
const SLUGS = INDUSTRIES.map((i) => i.slug);
const SIZES = ["hero", "card", "thumb"];
const ICONS = [
  "fit",
  "diagnostic",
  "tracker",
  "offers",
  "alerts",
  "practice",
  "calendar",
  "success",
  "warning",
  "info",
  "empty",
  "search",
  "filter",
  "external",
  "bookmark",
  "drag",
  "close",
  "menu",
];
const EMPTIES = ["postings", "tracker", "saved", "dates"];
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// `/dev/*` is not served in production (notFound), so these run against `next dev`.
const DEV_URL = process.env.DEV_URL ?? "http://localhost:3100";

test.describe("gallery", () => {
  test.skip(!!process.env.BASE_URL && !process.env.DEV_URL, "dev-only route");
  test.use({ baseURL: DEV_URL });

  test("shows every cover (each industry x three sizes x two surfaces), icon and illustration", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/dev/art");
    await expect(page.getByRole("heading", { level: 1, name: "Showcase de arte" })).toBeVisible();

    for (const slug of SLUGS) {
      const row = page.locator(`[data-cover-row="${slug}"]`);
      for (const surface of ["page", "panel"]) {
        const sample = row.locator(`[data-sample="${surface}"]`);
        for (const size of SIZES) {
          await expect(
            sample.locator(`svg[data-cover="${slug}"][data-size="${size}"]`),
          ).toHaveCount(1);
        }
      }
    }
    for (const name of ICONS) {
      await expect(page.locator(`[data-icon-cell="${name}"] svg[data-icon="${name}"]`)).toHaveCount(
        2,
      );
    }
    for (const kind of EMPTIES) {
      await expect(
        page.locator(`[data-empty-kind="${kind}"] svg[data-empty-art="${kind}"]`),
      ).toHaveCount(2);
    }
    expect(errors).toEqual([]);
  });

  test("does not scroll sideways at 375 px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/dev/art");
    const fits = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    );
    expect(fits).toBe(true);
  });

  test("covers are deterministic: same slug and size, same markup, on both surfaces and on reload", async ({
    page,
  }) => {
    await page.goto("/dev/art");
    const read = () =>
      page.evaluate(() => {
        const out: Record<string, string[]> = {};
        document.querySelectorAll("svg[data-cover]").forEach((el) => {
          const key = `${el.getAttribute("data-cover")}/${el.getAttribute("data-size")}`;
          (out[key] ??= []).push(el.outerHTML);
        });
        return out;
      });
    const first = await read();
    expect(Object.keys(first)).toHaveLength(SLUGS.length * SIZES.length);
    for (const [key, markups] of Object.entries(first)) {
      expect(markups, key).toHaveLength(2);
      expect(markups[0], key).toBe(markups[1]);
    }
    await page.reload();
    expect(await read()).toEqual(first);
    // Different industries draw different art.
    const heroes = SLUGS.map((s) => first[`${s}/hero`]![0]);
    expect(new Set(heroes).size).toBe(SLUGS.length);
  });

  test("every icon is aria-hidden or has a title; every illustration is aria-hidden", async ({
    page,
  }) => {
    await page.goto("/dev/art");
    const bad = await page.evaluate(() =>
      [...document.querySelectorAll("svg[data-icon]")]
        .filter((svg) => {
          const hidden = svg.getAttribute("aria-hidden") === "true";
          const titled =
            svg.getAttribute("role") === "img" && !!svg.querySelector("title")?.textContent;
          return !hidden && !titled;
        })
        .map((svg) => svg.getAttribute("data-icon")),
    );
    expect(bad).toEqual([]);
    const titled = await page.locator('svg[data-icon][role="img"]').count();
    expect(titled).toBeGreaterThan(0);
    const exposed = await page.evaluate(
      () =>
        [...document.querySelectorAll("svg[data-empty-art], svg[data-cover]")].filter(
          (svg) => svg.getAttribute("aria-hidden") !== "true",
        ).length,
    );
    expect(exposed).toBe(0);
  });

  test("the art is pure inline SVG: no images, no external references, no scripts", async ({
    page,
  }) => {
    const requests: string[] = [];
    page.on("request", (r) => requests.push(r.url()));
    await page.goto("/dev/art");
    await page.waitForLoadState("networkidle");
    const found = await page.evaluate(() => {
      const svgs = [
        ...document.querySelectorAll("svg[data-cover], svg[data-icon], svg[data-empty-art]"),
      ];
      return {
        count: svgs.filter((s) => s.closest("main")).length,
        foreign: svgs.filter((s) => s.querySelector("image, foreignObject, script, style, use"))
          .length,
        external: svgs.filter((s) => /https?:|url\(/.test(s.outerHTML)).length,
      };
    });
    expect(found.count).toBe(INDUSTRIES.length * 6 + ICON_NAMES.length * 2 + 3 + 8); // gallery in <main>: covers (three sizes x two surfaces per industry) + icons (all x 2 + 3 titled) + illustrations; shell icons are checked below, not counted
    expect(found.foreign).toBe(0);
    expect(found.external).toBe(0);
    const origin = new URL(page.url()).origin;
    expect(requests.filter((u) => !u.startsWith(origin) && !u.startsWith("data:"))).toEqual([]);
  });
});

test.describe("axe", () => {
  test.skip(!!process.env.BASE_URL && !process.env.DEV_URL, "dev-only route");
  test.use({ baseURL: DEV_URL });

  test("/dev/art has no WCAG 2.2 AA violations", async ({ page }) => {
    await page.goto("/dev/art");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(600);
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    const summary = violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ")),
    }));
    expect(summary, `axe violations on /dev/art`).toEqual([]);
  });
});

test.describe("where the art is used", () => {
  test("the industries hub shows one card per industry, a photo or its cover art", async ({
    page,
  }) => {
    await page.goto("/industrias");
    for (const slug of SLUGS) {
      const card = page.getByRole("main").locator(`a[href="/industrias/${slug}"]`).first();
      const photo = card.locator("img").first();
      // A guide without a photo yet draws its generated cover instead.
      if (await photo.count()) await expect(photo).toHaveAttribute("alt", /.+/);
      else await expect(card.locator(`svg[data-cover="${slug}"]`)).toHaveCount(1);
    }
  });

  test("an industry without a photo opens with its cover art, decorative", async ({ page }) => {
    await page.goto("/industrias/emprendimiento");
    const main = page.getByRole("main");
    await expect(main.locator('svg[data-cover="emprendimiento"][data-size="hero"]')).toBeVisible();
    await expect(main.locator('svg[data-cover="emprendimiento"]').first()).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  test("an industry guide opens with its own photo, decorative", async ({ page }) => {
    await page.goto("/industrias/consultoria");
    await expect(page.getByRole("main").locator("img[alt='']").first()).toBeVisible();
  });

  test("an empty tracker shows its illustration", async ({ page }) => {
    await page.goto("/candidaturas");
    await expect(page.locator('svg[data-route-art="tracker"]')).toBeVisible();
  });

  test("the OG image of an industry is a PNG", async ({ page, request }) => {
    await page.goto("/industrias/data-science");
    const href = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(href).toContain("/industrias/data-science/opengraph-image");
    const res = await request.get(new URL(href!, page.url()).pathname);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("image/png");
    expect((await res.body()).byteLength).toBeGreaterThan(5_000);
  });
});

test("the CSP is not tripped by the art (no violations on the gallery or the hub)", async ({
  page,
}) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (/content security policy|refused to/i.test(m.text())) violations.push(m.text());
  });
  for (const route of ["/dev/art", "/industrias", "/industrias/banca-de-inversion"]) {
    await page.goto(route);
    await page.waitForLoadState("networkidle");
  }
  expect(violations).toEqual([]);
});
