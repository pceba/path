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
  const savedButton = main.getByRole("button", { name: /^Guardar:/ });
  await expect(savedButton).toBeVisible();
  await expect(savedButton).toHaveAttribute("aria-pressed", "true");
  await expect(savedButton).toHaveText("Guardar");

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

test("/recursos: chip links preserve q and guardados and external navigation syncs state", async ({
  page,
}) => {
  await page.goto("/recursos");
  const main = page.getByRole("main");

  // Save a resource and activate both client filters (guardados + q).
  await main
    .getByRole("button", { name: /^Guardar:/ })
    .first()
    .click();
  const savedToggle = main.getByRole("button", { name: /^Guardados/ });
  await expect(async () => {
    if ((await savedToggle.getAttribute("aria-pressed")) !== "true") {
      await savedToggle.click();
    }
    await expect(page).toHaveURL(/guardados=1/, { timeout: 1000 });
  }).toPass();

  const search = main.getByRole("searchbox", { name: "Buscar recursos" });
  await search.fill("estimación");
  await expect(page).toHaveURL(/q=estimaci/);

  // Clicking an industry chip link must preserve both q and guardados in the URL and UI.
  await openFilters(page);
  const consultoriaLink = page
    .getByRole("group", { name: "Industria" })
    .getByRole("link", { name: "Consultoría" });
  await expect(consultoriaLink).toHaveAttribute("href", /industria=consultoria/);
  await expect(consultoriaLink).toHaveAttribute("href", /q=estimaci/);
  await expect(consultoriaLink).toHaveAttribute("href", /guardados=1/);
  await consultoriaLink.click();
  await closeFilters(page);

  await expect(page).toHaveURL(/industria=consultoria/);
  await expect(page).toHaveURL(/q=estimaci/);
  await expect(page).toHaveURL(/guardados=1/);
  await expect(search).toHaveValue("estimación");
  await expect(savedToggle).toHaveAttribute("aria-pressed", "true");

  // Resetting via FilterBar clears server and client filters and syncs UI state.
  await main.getByRole("link", { name: "Quitar filtros" }).first().click();
  await expect(page).toHaveURL(/\/recursos$/);
  await expect(search).toHaveValue("");
  await expect(savedToggle).toHaveAttribute("aria-pressed", "false");

  // Browser back restores the previous URL and re-syncs local search + saved state.
  await page.goBack();
  await expect(page).toHaveURL(/industria=consultoria/);
  await expect(search).toHaveValue("estimación");
  await expect(savedToggle).toHaveAttribute("aria-pressed", "true");
});

test("/recursos: clearing filters cancels pending search debounce and server-empty state resets", async ({
  page,
}) => {
  await page.goto("/recursos?industria=consultoria");
  const main = page.getByRole("main");
  const search = main.getByRole("searchbox", { name: "Buscar recursos" });

  // Type and immediately clear before the 250ms debounce fires; stale text must not reappear.
  await search.fill("temporal");
  await main.getByRole("link", { name: "Quitar filtros" }).first().click();
  await expect(page).toHaveURL(/\/recursos$/);
  await page.waitForTimeout(350);
  await expect(page).toHaveURL(/\/recursos$/);
  await expect(search).toHaveValue("");

  // Server-empty combination shows Quitar filtros and resets back to all resources.
  await page.goto("/recursos?industria=consultoria&tipo=libro");
  await expect(main.getByRole("heading", { name: "Sin recursos" })).toBeVisible();
  const emptyReset = main.getByRole("button", { name: "Quitar filtros" });
  await expect(emptyReset).toBeVisible();
  await emptyReset.click();
  await expect(page).toHaveURL(/\/recursos$/);
  expect(
    await main.locator("h2:not(aside h2, dialog h2, [role=dialog] h2)").count(),
  ).toBeGreaterThan(0);
});
