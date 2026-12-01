import { expect, test } from "@playwright/test";

test("big law: hub -> como-funciona -> subsectores -> el-trabajo -> perfiles -> empresas", async ({
  page,
}) => {
  await page.goto("/industrias/big-law");
  await expect(page.getByRole("heading", { level: 1, name: "Big Law" })).toBeVisible();
  await page.getByRole("link", { name: /Empieza por/ }).click();
  await expect(page).toHaveURL(/\/industrias\/big-law\/como-funciona$/);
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

test("big law: hub -> proceso -> ejercicio -> recursos and the library filter", async ({
  page,
}) => {
  await page.goto("/industrias/big-law");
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
  await next();
  await expect(page).toHaveURL(/\/recursos$/);
  await expect(page.getByRole("heading", { level: 1, name: "Recursos" })).toBeVisible();
  await page.goto("/recursos?industria=big-law");
  await expect(page.getByText("Ley 34/2006 sobre el acceso").first()).toBeVisible();
});
