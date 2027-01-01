import { expect, test, type Page } from "@playwright/test";
import { openFilters } from "./helpers";

/** The cards of the guides library; the areas above it have their own headings. */
const guides = (page: Page) =>
  page.getByRole("region", { name: "Guías de selección" }).locator("h3:not(aside h3)");

test("/preparacion: search and industry chips filter the guides", async ({ page }) => {
  await page.goto("/preparacion");
  const main = page.getByRole("main");
  const all = await guides(page).count();
  expect(all).toBeGreaterThan(2);

  // The list is static until the script runs: type again if it was not ready yet.
  await expect(async () => {
    await main.getByRole("searchbox", { name: "Buscar guías" }).fill("caso");
    await expect.poll(() => guides(page).count(), { timeout: 1000 }).toBeLessThan(all);
  }).toPass();
  expect(await guides(page).count()).toBeGreaterThan(0);
  await main.getByRole("searchbox", { name: "Buscar guías" }).fill("");

  await openFilters(page);
  await main
    .getByRole("group", { name: "Industria" })
    .getByRole("button", { name: "Consultoría" })
    .click();
  expect(await guides(page).count()).toBeLessThan(all);
  await main.getByRole("button", { name: "Quitar filtros" }).last().click();
  await expect(guides(page)).toHaveCount(all);
});

test("/preparacion: saving a guide shows it under Guardados and survives a reload", async ({
  page,
}) => {
  await page.goto("/preparacion");
  const main = page.getByRole("main");
  await main.getByRole("button", { name: "Guardar: Entrevistas de caso" }).click();
  await page.reload();
  const toggle = main.getByRole("button", { name: /^Guardados/ });
  await expect(toggle).toContainText("1");
  await toggle.click();
  await expect(guides(page)).toHaveCount(1);
  await expect(main.getByRole("link", { name: "Entrevistas de caso" })).toBeVisible();
  const savedButton = main.getByRole("button", { name: "Guardar: Entrevistas de caso" });
  await expect(savedButton).toHaveAttribute("aria-pressed", "true");
  await expect(savedButton).toHaveText("Guardar");
});

test("/preparacion has no horizontal scroll at 375 px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/preparacion");
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(over).toBe(false);
});
