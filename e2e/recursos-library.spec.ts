import { expect, test } from "@playwright/test";
import { closeFilters, openFilters } from "./helpers";

test("/recursos: search narrows the list, syncs URL, and resets from empty state", async ({
  page,
}) => {
  await page.goto("/recursos");
  const main = page.getByRole("main");
  const all = await main.locator("h2:not(aside h2, dialog h2, [role=dialog] h2)").count();
  // The list is static until the script runs: type again if it was not ready yet.
  await expect(async () => {
    await main.getByRole("searchbox", { name: "Buscar recursos" }).fill("estimación");
    await expect(page).toHaveURL(/q=estimaci/, { timeout: 1000 });
  }).toPass();
  const some = await main.locator("h2:not(aside h2, dialog h2, [role=dialog] h2)").count();
  expect(some).toBeGreaterThan(0);
  expect(some).toBeLessThan(all);

  await page.reload();
  await expect(main.getByRole("searchbox", { name: "Buscar recursos" })).toHaveValue("estimación");
  await expect(main.getByRole("button", { name: "Quitar filtros" })).toBeVisible();

  await main.getByRole("searchbox", { name: "Buscar recursos" }).fill("zzzxxqq");
  await expect(main.getByText("Ningún recurso coincide con tu búsqueda.")).toBeVisible();
  await main.getByRole("button", { name: "Quitar filtros" }).last().click();
  await expect(main.locator("h2:not(aside h2, dialog h2, [role=dialog] h2)")).toHaveCount(all);
});

test("/recursos: saved items persist, count and filter in the URL", async ({ page }) => {
  await page.goto("/recursos");
  const main = page.getByRole("main");
  const toggle = main.getByRole("button", { name: /^Guardados/ });
  await expect(async () => {
    if ((await toggle.getAttribute("aria-pressed")) !== "true") {
      await toggle.click();
    }
    await expect(page).toHaveURL(/guardados=1/, { timeout: 1000 });
  }).toPass();
  await expect(main.getByText(/Aún no has guardado ningún recurso/)).toBeVisible();
  await toggle.click();

  await main
    .getByRole("button", { name: /^Guardar:/ })
    .first()
    .click();
  await expect(toggle).toContainText("1");
  expect(await page.evaluate(() => localStorage.getItem("path.saved.v1"))).toMatch(/^\["r:/);

  await page.reload();
  await expect(main.getByRole("button", { name: /^Guardados/ })).toContainText("1");
  await main.getByRole("button", { name: /^Guardados/ }).click();
  await expect(page).toHaveURL(/guardados=1/);
  await expect(main.locator("h2:not(aside h2, dialog h2, [role=dialog] h2)")).toHaveCount(1);
  await expect(main.getByRole("button", { name: /^Quitar de guardados:/ })).toBeVisible();

  await page.reload();
  await expect(main.locator("h2:not(aside h2, dialog h2, [role=dialog] h2)")).toHaveCount(1);
});

test("/recursos: Tipo group opens with Todos and cards show type and domain", async ({ page }) => {
  await page.goto("/recursos?tipo=web-oficial");
  await openFilters(page);
  await expect(
    page.getByRole("group", { name: "Tipo" }).getByRole("link", { name: "Todos" }),
  ).toBeVisible();
  await closeFilters(page);
  const first = page.getByRole("main").getByRole("listitem").filter({ hasText: "Revisado el" });
  await expect(first.first()).toContainText("Web oficial");
  await expect(first.first()).toContainText(/\w+\.\w+/);
});
