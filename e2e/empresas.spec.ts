import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { closeFilters, openFilters } from "./helpers";

// Company profiles: the directory, its filters, and one profile end to end. The facts and their
// sources are unit-tested in src/lib/companies/companies.test.ts.
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test("directory: grouped by industry, then narrowed by the filters in the URL", async ({
  page,
}) => {
  await page.goto("/empresas");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Conoce la empresa antes de aplicar",
  );
  await expect(page.getByRole("heading", { level: 2, name: "Consultoría" })).toBeVisible();

  const main = page.getByRole("main");
  // The page is static and the filters start with the script: type again if it was not ready yet.
  await expect(async () => {
    await page.getByLabel("Buscar empresa").fill("deloitte");
    await expect(main.getByRole("status")).toHaveText("1 empresa", { timeout: 1000 });
  }).toPass();
  await expect(page).toHaveURL(/q=deloitte/);

  await page.goto("/empresas?industria=big-law");
  await expect(main.getByRole("link", { name: /Garrigues/ })).toBeVisible();
  await expect(main.getByRole("link", { name: /McKinsey/ })).toHaveCount(0);
  await openFilters(page);
  await page
    .getByRole("group", { name: "Industria" })
    .getByRole("button", { name: "Todas" })
    .click();
  await closeFilters(page);
  await expect(main.getByRole("link", { name: /McKinsey/ }).first()).toBeVisible();
});

test("directory: a search with no result offers a way back", async ({ page }) => {
  await page.goto("/empresas?q=zzzz");
  await page.getByRole("button", { name: "Quitar filtros" }).last().click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("en siete industrias");
});

test("directory mobile: full-width search stacks above Ciudad and FilterBar/sheet expose reset", async ({
  page,
}) => {
  for (const viewport of [
    { width: 375, height: 812 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/empresas?industria=big-law");
    const search = page.getByLabel("Buscar empresa");
    const city = page.getByLabel("Ciudad");
    const toggle = page.getByRole("button", { name: /^Filtros de empresas/ });
    const inlineReset = page.getByRole("button", { name: "Quitar filtros" }).first();

    await expect(search).toBeVisible();
    await expect(inlineReset).toBeVisible();

    const searchBox = await search.boundingBox();
    const cityBox = await city.boundingBox();
    const toggleBox = await toggle.boundingBox();
    expect(searchBox!.width).toBeGreaterThan(viewport.width - 64);
    expect(cityBox!.y).toBeGreaterThanOrEqual(searchBox!.y + searchBox!.height - 1);
    expect(toggleBox!.y).toBeGreaterThanOrEqual(searchBox!.y + searchBox!.height - 1);

    await toggle.click();
    const sheet = page.getByRole("dialog", { name: "Filtros de empresas" });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Quitar filtros" })).toBeVisible();
    await sheet.getByRole("button", { name: "Quitar filtros" }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByRole("main").getByRole("status")).toContainText("en siete industrias");
  }
});

test("profile: who they are, how to get in, sources and similar firms", async ({ page }) => {
  await page.goto("/empresas/deloitte");
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Deloitte" })).toBeVisible();
  for (const name of ["Quiénes son", "Cómo se entra", "Prepárate para entrar"]) {
    await expect(main.getByRole("heading", { name })).toBeVisible();
  }
  const kinds = main.getByRole("list", { name: "Clasificación" });
  await expect(kinds).toContainText("Big Four");
  await expect(kinds.getByRole("link", { name: "Consultoría" })).toHaveAttribute(
    "href",
    "/industrias/consultoria",
  );
  // An edition that is over says so, instead of looking like a date to come.
  await expect(
    main.getByText(/^Última edición: 9 de febrero al 12 de marzo de 2026$/),
  ).toBeVisible();
  await expect(
    main.getByRole("region", { name: "Empresas parecidas" }).getByRole("link").first(),
  ).toBeVisible();
});

test("profile: adding the firm puts it in the tracker of this browser", async ({ page }) => {
  await page.goto("/empresas/garrigues");
  await page.getByRole("button", { name: "Añadir a candidaturas" }).click();
  await expect(page.getByText("Garrigues añadida a tus candidaturas.")).toBeVisible();
  await page.goto("/candidaturas");
  await expect(page.getByRole("main").getByText("Garrigues").first()).toBeVisible();
});

test("follow: profile header toggles aria-pressed and persists in localStorage", async ({
  page,
}) => {
  await page.goto("/empresas/mckinsey");
  const followBtn = page
    .getByRole("main")
    .getByRole("button", { name: "Seguir empresa: McKinsey & Company" });
  await expect(followBtn).toHaveAttribute("aria-pressed", "false");
  await expect(followBtn).toHaveText("Seguir empresa");
  await followBtn.click();

  await expect(followBtn).toHaveAttribute("aria-pressed", "true");
  await expect(followBtn).toHaveText("Siguiendo");
  await expect(page.getByText(/Guardada en este navegador/)).toBeVisible();

  await page.reload();
  const reloadedBtn = page
    .getByRole("main")
    .getByRole("button", { name: "Seguir empresa: McKinsey & Company" });
  await expect(reloadedBtn).toHaveAttribute("aria-pressed", "true");
  await expect(reloadedBtn).toHaveText("Siguiendo");
});

test("follow: card toggle does not navigate and Solo seguidas filters and persists in URL", async ({
  page,
}) => {
  await page.goto("/empresas");
  const main = page.getByRole("main");

  const cardBtn = main.getByRole("button", { name: "Seguir empresa: McKinsey & Company" });
  await cardBtn.click();
  await expect(page).toHaveURL(/\/empresas$/);
  await expect(cardBtn).toHaveAttribute("aria-pressed", "true");
  await expect(cardBtn).toHaveText("Siguiendo");

  await openFilters(page);
  await page
    .getByRole("group", { name: "Seguimiento" })
    .getByRole("button", { name: /Solo seguidas/ })
    .click();
  await closeFilters(page);

  await expect(page).toHaveURL(/seguidas=1/);
  await expect(main.getByRole("status")).toHaveText("1 empresa");
  await expect(main.getByRole("link", { name: "McKinsey & Company" })).toBeVisible();

  await page.reload();
  await expect(page).toHaveURL(/seguidas=1/);
  await expect(main.getByRole("status")).toHaveText("1 empresa");
  await expect(main.getByRole("link", { name: "McKinsey & Company" })).toBeVisible();
});

test("an unknown firm is a 404", async ({ page }) => {
  const res = await page.goto("/empresas/no-existe");
  expect(res?.status()).toBe(404);
});

for (const path of ["/empresas", "/empresas/deloitte"]) {
  test(`axe: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(600);
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target)])).toEqual([]);
  });

  test(`no sideways scroll: ${path}`, async ({ page }) => {
    await page.goto(path);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
  });
}
