import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The "Siguiente paso" band (src/components/next-step). The resolver is unit-tested in
// src/lib/next-step/resolve.test.ts; here we check what a visitor sees and where the links go.

/** Pages that exist on `main` today. */
const LIVE = [
  "/diagnostico",
  "/industrias",
  "/industrias/consultoria",
  "/industrias/consultoria/como-funciona",
  "/industrias/banca-de-inversion/proceso",
  "/preparacion",
  "/recursos",
  "/ofertas",
  "/encaje",
  "/calendario",
  "/candidaturas",
  "/contribuir",
];

/** Pages other sessions of the Phase 1 batch build; they are checked once they exist. */
const SKELETON = [
  "/alertas",
  "/preparacion/cv",
  "/preparacion/cv/revisar",
  "/preparacion/ejercicios",
  "/preparacion/preguntas",
  "/preparacion/practica-ia",
  "/preparacion/guias/entrevistas-de-caso",
  "/eventos",
  "/comunidad",
  "/comunidad/preguntas",
  "/comunidad/practica-en-pareja",
  "/comunidad/asociaciones",
  "/comunidad/universidades",
  "/industrias/consultoria/subsectores",
  "/industrias/private-equity/ejercicio",
];

async function expectBand(page: Page) {
  const band = page.getByTestId("next-step");
  await expect(band).toBeVisible();
  await expect(band.getByRole("heading", { level: 2, name: "Siguiente paso" })).toBeVisible();
  const links = band.getByRole("link");
  const count = await links.count();
  expect(count).toBeGreaterThanOrEqual(1);
  expect(count).toBeLessThanOrEqual(2);
  return band;
}

for (const path of LIVE) {
  test(`next step: band on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expectBand(page);
  });
}

for (const path of SKELETON) {
  test(`next step: band on ${path} (skeleton page)`, async ({ page }) => {
    const res = await page.goto(path);
    test.skip(res?.status() === 404, `${path} is built by another Phase 1 session`);
    await expectBand(page);
  });
}

test("next step: sits between the page and the footer", async ({ page }) => {
  await page.goto("/ofertas");
  const band = await page.getByTestId("next-step").boundingBox();
  const footer = await page.locator("footer").first().boundingBox();
  const h1 = await page.getByRole("heading", { level: 1 }).boundingBox();
  expect(band && footer && h1).toBeTruthy();
  expect(band!.y).toBeGreaterThan(h1!.y);
  expect(band!.y + band!.height).toBeLessThanOrEqual(footer!.y + 1);
});

test("next step: pages without an entry show no band", async ({ page }) => {
  for (const path of ["/", "/empezar", "/legal/privacidad", "/entrar"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.getByTestId("next-step"), path).toHaveCount(0);
  }
});

test("next step: a chapter points to the next chapter and the industry's exercise", async ({
  page,
}) => {
  await page.goto("/industrias/consultoria/como-funciona");
  const band = await expectBand(page);
  const hrefs = await band
    .getByRole("link")
    .evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(hrefs).toEqual([
    "/industrias/consultoria/subsectores",
    "/industrias/consultoria/ejercicio",
  ]);
});

test("next step: follows the pathname after in-app navigation", async ({ page }) => {
  await page.goto("/ofertas");
  const first = await expectBand(page);
  await expect(first.getByRole("link", { name: "Activar alertas" })).toHaveAttribute(
    "href",
    "/alertas",
  );
  await first.getByRole("link", { name: "Abrir candidaturas" }).click();
  await expect(page).toHaveURL(/\/candidaturas$/);
  // Same layout instance, new pathname: the band re-resolves instead of keeping /ofertas' actions.
  const band = page.getByTestId("next-step");
  await expect(band.getByRole("link", { name: "Ver el calendario" })).toBeVisible();
  await expect(band.getByRole("link", { name: "Activar alertas" })).toHaveCount(0);
});

test("next step: no axe violations and keyboard reachable", async ({ page }) => {
  await page.goto("/preparacion");
  const band = await expectBand(page);
  const results = await new AxeBuilder({ page }).include('[data-testid="next-step"]').analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
  const first = band.getByRole("link").first();
  await first.focus();
  await expect(first).toBeFocused();
});

test("next step: no horizontal scroll at 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/industrias/consultoria/como-funciona");
  await expectBand(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(overflow).toBe(false);
});
