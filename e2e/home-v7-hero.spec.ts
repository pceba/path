import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The home hero (docs/decisions.md 016): static "Tu carrera profesional empieza aquí" headline,
// one line, two actions and the Madrid towers. No figures.
const PATH = "/";
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const NAME = "Tu carrera profesional empieza aquí";
const hero = (page: Page) => page.getByRole("region", { name: NAME });

test.describe("hero headline and conversion", () => {
  test("accessible name, one line and two actions, with no figures or pause button", async ({
    page,
  }) => {
    await page.goto(PATH);
    await expect(page.getByRole("heading", { level: 1, name: NAME })).toBeVisible();
    await expect(page.getByTestId("hero-rotator")).toHaveCount(0);
    await expect(hero(page).getByRole("button", { name: /el titular/ })).toHaveCount(0);
    await expect(
      hero(page).getByText(/^Entiende el sector, prepara las entrevistas/),
    ).toBeVisible();
    await expect(hero(page).getByRole("link")).toHaveCount(2);
    await expect(hero(page).getByRole("link", { name: "Elegir industria" })).toHaveAttribute(
      "href",
      "/industrias",
    );
    await expect(hero(page).getByRole("link", { name: "Revisar mi CV" })).toHaveAttribute(
      "href",
      "/preparacion/cv/revisar",
    );
    // Pablo, 2026-12-29: too much data in the old hero, and no salaries.
    expect(await hero(page).innerText()).not.toMatch(/[\d€%]/);
  });

  test("the accent line is upright, block, the size of the h1, in the accent colour", async ({
    page,
  }) => {
    await page.goto(PATH);
    const h1 = page.getByRole("heading", { level: 1, name: NAME });
    const h1Size = await h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    const accentSpan = h1.locator("span", { hasText: "profesional" });
    await expect(accentSpan).toBeVisible();
    const word = await accentSpan.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        display: s.display,
        size: parseFloat(s.fontSize),
        style: s.fontStyle,
        color: s.color,
      };
    });
    expect(word.display).toBe("block");
    expect(word.style).toBe("normal");
    expect(word.size).toBe(h1Size);
    const accent = await page.evaluate(() => {
      const probe = document.createElement("i");
      probe.style.color = "var(--color-accent)";
      document.body.append(probe);
      const c = getComputedStyle(probe).color;
      probe.remove();
      return c;
    });
    expect(word.color).toBe(accent);
  });
});

test("text and actions fit above the fold at 1280x720, and the picture is decoration", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(PATH);
  const cta = (await hero(page).getByRole("link", { name: "Elegir industria" }).boundingBox())!;
  expect(cta.y + cta.height).toBeLessThanOrEqual(720);
  const scene = page.getByTestId("hero-scene");
  await expect(scene).toHaveAttribute("aria-hidden", "true");
  await expect(scene.locator("img")).toHaveJSProperty("complete", true);
});

// The static headline must stay clear of the Madrid towers on desktop viewports.
for (const width of [1024, 1280]) {
  test.describe(`headline and towers at ${width}px`, () => {
    test.use({ viewport: { width, height: 860 } });

    test("static headline ends clear of the towers", async ({ page, isMobile }) => {
      test.skip(isMobile, "stacked layout: the towers sit under the actions");
      await page.goto(PATH);
      const edges = await page.evaluate(() => {
        const h1 = document.querySelector<HTMLElement>("h1")!;
        const scene = document
          .querySelector<HTMLElement>("[data-testid=hero-scene] img")!
          .getBoundingClientRect();
        // The first tower starts 9% into the picture; left of it there are only low roofs.
        const towers = scene.left + scene.width * 0.09;
        return { towers, right: h1.getBoundingClientRect().right };
      });
      expect(edges.right, "h1 must end left of the towers").toBeLessThanOrEqual(edges.towers - 24);
    });
  });
}

test("no horizontal scroll", async ({ page }) => {
  await page.goto(PATH);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("axe", async ({ page }) => {
  await page.goto(PATH);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(600);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ")),
  }));
  expect(summary, `axe violations on ${PATH}`).toEqual([]);
});
