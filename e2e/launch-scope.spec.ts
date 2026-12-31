import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const STATUS_LINE = "Guía en preparación: estos capítulos aún no tienen revisión profesional.";
const AI_LABEL =
  "Estás hablando con una IA: responde el modelo de tu proveedor con tu clave. Puede equivocarse; contrasta lo importante.";

test("sitemap includes consultoria and excludes non-indexed industries", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/industrias</loc>");
  expect(xml).toContain("/industrias/consultoria</loc>");
  expect(xml).toContain("/industrias/consultoria/como-funciona</loc>");

  expect(xml).not.toContain("/industrias/private-equity</loc>");
  expect(xml).not.toContain("/industrias/private-equity/como-funciona</loc>");
  expect(xml).not.toContain("/industrias/banca-de-inversion</loc>");
  expect(xml).not.toContain("/industrias/banca-de-inversion/proceso</loc>");
  expect(xml).not.toContain("/industrias/big-law</loc>");
  expect(xml).not.toContain("/comunidad/preguntas</loc>");
  expect(xml).not.toContain("/comunidad/practica-en-pareja</loc>");
  expect(xml).not.toContain("/comunidad/universidades</loc>");
  expect(xml).toContain("/comunidad/asociaciones</loc>");
  expect(xml).toContain("/comunidad/reto-path</loc>");
});

test("non-indexed chapter carries noindex meta and non-indexed hub shows status line", async ({
  page,
}) => {
  await page.goto("/industrias/private-equity/como-funciona");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/i);

  await page.goto("/industrias/private-equity");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/i);
  await expect(page.getByText(STATUS_LINE, { exact: true })).toBeVisible();
  const hubAxe = await new AxeBuilder({ page }).include("main").withTags(TAGS).analyze();
  expect(hubAxe.violations).toEqual([]);

  await page.goto("/industrias/consultoria");
  await expect(page.getByText(STATUS_LINE, { exact: true })).toHaveCount(0);
});

test("home logo wall keeps non-affiliation notice and footer drops GitHub", async ({ page }) => {
  await page.goto("/");

  const wall = page.getByRole("region", { name: "Empresas que analizan las guías" });
  await expect(wall).toBeVisible();
  await expect(wall.getByText("Path no está afiliado a ninguna de ellas.")).toBeVisible();
  // A logo leads to the firm's profile on Path (plus one link to all of them), never out of the site.
  const targets = await wall
    .getByRole("link")
    .evaluateAll((links) => links.map((a) => a.getAttribute("href")));
  expect(targets.length).toBeGreaterThan(0);
  for (const href of targets) expect(href).toMatch(/^\/empresas(\/[a-z0-9-]+)?$/);
  await expect(wall.locator("[data-copy]")).toHaveCount(4);

  const footer = page.locator("footer");
  await expect(
    footer.getByText("Path es una guía gratuita hecha desde España. Cada dato lleva su fuente."),
  ).toBeVisible();
  await expect(footer.getByRole("link", { name: /GitHub/i })).toHaveCount(0);
  await expect(footer.locator('a[href*="github.com"]')).toHaveCount(0);
  await expect(footer.getByText(/código abierto/i)).toHaveCount(0);
  await expect(footer.getByText(/Código MIT/i)).toHaveCount(0);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const axe = await new AxeBuilder({ page })
    .include("section[aria-labelledby='empresas-titulo']")
    .include("footer")
    .withTags(TAGS)
    .analyze();
  expect(axe.violations).toEqual([]);
});

test("AI Act art. 50 label is visible in Práctica con IA and axe clean", async ({ page }) => {
  await page.goto("/preparacion/practica-ia");

  const label = page.getByText(AI_LABEL, { exact: true });
  await label.scrollIntoViewIfNeeded();
  await expect(label).toBeVisible();

  // When the chat panel is on screen, the AI disclosure sits right above the conversation log.
  const positions = await page.evaluate((text) => {
    const p = [...document.querySelectorAll("p")].find((el) => el.textContent?.trim() === text);
    const log = document.querySelector('[role="log"]');
    if (!p || !log) return null;
    const pr = p.getBoundingClientRect();
    const lr = log.getBoundingClientRect();
    return {
      labelTop: pr.top,
      labelBottom: pr.bottom,
      logTop: lr.top,
      viewportH: window.innerHeight,
    };
  }, AI_LABEL);
  expect(positions).not.toBeNull();
  expect(positions!.labelBottom).toBeLessThanOrEqual(positions!.logTop + 2);
  expect(positions!.labelTop).toBeGreaterThanOrEqual(0);
  expect(positions!.labelBottom).toBeLessThanOrEqual(positions!.viewportH);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const axe = await new AxeBuilder({ page }).include("main").withTags(TAGS).analyze();
  expect(axe.violations).toEqual([]);
});

test("AI Act art. 50 label is visible without scrolling in Revisar CV and axe clean", async ({
  page,
}) => {
  await page.goto("/preparacion/cv/revisar");

  const label = page.getByText(AI_LABEL, { exact: true });
  await expect(label).toBeVisible();

  const box = await label.boundingBox();
  const viewportH = await page.evaluate(() => window.innerHeight);
  expect(box).not.toBeNull();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewportH);

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  const axe = await new AxeBuilder({ page }).include("main").withTags(TAGS).analyze();
  expect(axe.violations).toEqual([]);
});
