import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// The "Siguiente paso" band (src/components/next-step). Action presets and normalization are
// unit-tested in src/lib/next-step/actions.test.ts and NextStepBand.test.tsx; here we check what
// a visitor sees and where the links go.

/** Active public pages that explicitly opt into `<NextStepBand />`. */
const PAGES_WITH_BAND = [
  "/diagnostico",
  "/industrias",
  "/preparacion/cv",
  "/preparacion/cv/revisar",
  "/estudio",
  "/preparacion/preguntas",
  "/preparacion/practica-ia",
  "/recursos",
  "/ofertas",
  "/encaje",
  "/eventos",
  "/calendario",
  "/empresas",
  "/candidaturas",
  "/alertas",
  "/contribuir",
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

for (const path of PAGES_WITH_BAND) {
  test(`next step: band on ${path}`, async ({ page }) => {
    await page.goto(path);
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

test("next step: omitted routes, hubs, closing-band pages, stubs, and industry chapters show no band", async ({
  page,
}) => {
  for (const path of [
    "/",
    "/empezar",
    "/legal/privacidad",
    "/entrar",
    "/preparacion",
    "/preparacion/ejercicios",
    "/preparacion/guias/entrevistas-de-caso",
    "/comunidad",
    "/comunidad/asociaciones",
    "/comunidad/practica-en-pareja",
    "/comunidad/universidades",
    "/comunidad/preguntas",
    "/industrias/consultoria",
    "/industrias/consultoria/como-funciona",
    "/industrias/banca-de-inversion/proceso",
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.getByTestId("next-step"), path).toHaveCount(0);
  }
});

test("next step: /preparacion/preguntas shows only no-AI exercises and never links to peer-practice stub", async ({
  page,
}) => {
  await page.goto("/preparacion/preguntas");
  const band = await expectBand(page);
  const links = band.getByRole("link");
  await expect(links).toHaveCount(1);
  await expect(links.first()).toContainText("Hacer un ejercicio sin IA");
  await expect(links.first()).toHaveAttribute("href", "/preparacion/ejercicios");
  await expect(page.locator('a[href*="/comunidad/practica-en-pareja"]')).toHaveCount(0);
});

test("next step: /preparacion/cv preserves ?industria= on every CV review and fit CTA", async ({
  page,
}) => {
  await page.goto("/preparacion/cv?industria=consultoria");
  const main = page.getByRole("main");
  const cvLinks = main.locator('a[href^="/preparacion/cv/revisar"]');
  const fitLinks = main.locator('a[href^="/encaje"]');
  expect(await cvLinks.count()).toBeGreaterThanOrEqual(2);
  expect(await fitLinks.count()).toBeGreaterThanOrEqual(2);

  for (const href of await cvLinks.evaluateAll((els) => els.map((e) => e.getAttribute("href")))) {
    expect(href).toBe("/preparacion/cv/revisar?industria=consultoria");
  }
  for (const href of await fitLinks.evaluateAll((els) => els.map((e) => e.getAttribute("href")))) {
    expect(href).toBe("/encaje?industria=consultoria");
  }
});

test("next step: /alertas points to fit check and calendar without repeating /ofertas", async ({
  page,
}) => {
  await page.goto("/alertas");
  const band = await expectBand(page);
  const hrefs = await band
    .getByRole("link")
    .evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(hrefs).toEqual(["/encaje", "/calendario"]);
});

test("next step: updates after in-app navigation", async ({ page }) => {
  await page.goto("/ofertas");
  const first = await expectBand(page);
  await expect(first.getByRole("link", { name: "Activar alertas" })).toHaveAttribute(
    "href",
    "/alertas",
  );
  await first.getByRole("link", { name: "Abrir candidaturas" }).click();
  await expect(page).toHaveURL(/\/candidaturas$/);
  const band = page.getByTestId("next-step");
  await expect(band.getByRole("link", { name: "Ver el calendario" })).toBeVisible();
  await expect(band.getByRole("link", { name: "Activar alertas" })).toHaveCount(0);
});

test("next step: no axe violations and keyboard reachable", async ({ page }) => {
  await page.goto("/ofertas");
  const band = await expectBand(page);
  const results = await new AxeBuilder({ page }).include('[data-testid="next-step"]').analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
  const first = band.getByRole("link").first();
  await first.focus();
  await expect(first).toBeFocused();
});

test("next step: no horizontal scroll at 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/encaje");
  await expectBand(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(overflow).toBe(false);
});
