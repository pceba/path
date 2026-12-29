import { expect, test } from "@playwright/test";

test("investment banking: hub -> como-funciona -> subsectores -> el-trabajo -> perfiles -> empresas", async ({
  page,
}) => {
  await page.goto("/industrias/banca-de-inversion");
  await expect(page.getByRole("heading", { level: 1, name: "Banca de inversión" })).toBeVisible();
  await page.getByRole("link", { name: /Empieza por/ }).click();
  await expect(page).toHaveURL(/\/industrias\/banca-de-inversion\/como-funciona$/);
  await expect(page.getByRole("heading", { level: 1, name: "Cómo funciona" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Fuentes" })).toBeVisible();

  // The same ten chapters in every industry: Subsectores y roles, El trabajo, Perfiles y grados,
  // then Empresas en España.
  const next = () =>
    page
      .getByRole("navigation", { name: "Anterior y siguiente" })
      .getByRole("link", { name: /Siguiente/ })
      .click();
  await next();
  await expect(page).toHaveURL(/\/subsectores$/);
  await expect(page.getByRole("heading", { level: 1, name: "Subsectores y roles" })).toBeVisible();
  await next();
  await expect(page).toHaveURL(/\/el-trabajo$/);
  await expect(page.getByRole("heading", { level: 1, name: "El trabajo" })).toBeVisible();
  await next();
  await expect(page).toHaveURL(/\/perfiles$/);
  await expect(page.getByRole("heading", { level: 1, name: "Perfiles y grados" })).toBeVisible();
  await next();
  await expect(page).toHaveURL(/\/empresas$/);
  await expect(page.getByRole("heading", { level: 1, name: "Empresas en España" })).toBeVisible();
});

test("investment banking: hub -> proceso -> ejercicio -> recursos, sueldos and the library filter", async ({
  page,
}) => {
  await page.goto("/industrias/banca-de-inversion");
  await page
    .getByRole("region", { name: "La guía, en orden" })
    .getByRole("link", { name: /Proceso de selección/ })
    .click();
  await expect(page).toHaveURL(/\/proceso$/);
  await expect(page.getByRole("heading", { level: 1, name: "Proceso de selección" })).toBeVisible();
  // Proceso is followed by the industry's exercise, then Recursos.
  const next = () =>
    page
      .getByRole("navigation", { name: "Anterior y siguiente" })
      .getByRole("link", { name: /Siguiente/ })
      .click();
  await next();
  await expect(page).toHaveURL(/\/ejercicio$/);
  await expect(page.getByRole("heading", { level: 1, name: "Ejercicio" })).toBeVisible();
  await next();
  await expect(page).toHaveURL(/\/recursos$/);

  await page.goto("/industrias/banca-de-inversion/sueldos");
  await expect(page.getByRole("heading", { level: 1, name: "Sueldos" })).toBeVisible();
  await expect(page.getByText("Según Michael Page, 2026")).toBeVisible();

  await page.goto("/recursos?industria=banca-de-inversion");
  await expect(page.getByText("Alantra").first()).toBeVisible();
});

test("private equity chapters now render full cited content with sources", async ({ page }) => {
  await page.goto("/industrias/private-equity/perfiles");
  await expect(page.getByRole("heading", { level: 1, name: "Perfiles y grados" })).toBeVisible();
  const article = page.getByRole("article");
  await expect(article.getByRole("heading", { level: 2 }).first()).toBeVisible();
  await expect(page.getByRole("region", { name: "Fuentes" })).toBeVisible();
  await expect(page.getByText(/Falta la revisión de un profesional/)).toBeVisible();
});
