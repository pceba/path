import { expect, test } from "@playwright/test";
import { closeFilters, openFilters } from "./helpers";

test("calendario: honest empty dates, filter, add to tracker", async ({ page }) => {
  await page.goto("/calendario");
  await expect(
    page.getByRole("heading", { level: 1, name: "Calendario de procesos" }),
  ).toBeVisible();
  // R1 P1-3: the "no dates" message is said once, then a compact list; no dead controls.
  await expect(page.getByRole("heading", { name: "Aún no hay fechas publicadas" })).toBeVisible();
  await expect(page.getByText("Fechas aún no publicadas")).toHaveCount(0);
  await expect(page.getByText("Sin fechas", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Añadir al calendario" })).toHaveCount(0);
  // P2-5: programmes are grouped by industry, one compact row each with one official link.
  const followed = page.locator('section[aria-labelledby="cal-sin-fechas"]');
  const groups = followed.getByRole("heading", { level: 3 });
  expect(await groups.count()).toBeGreaterThan(1);
  await expect(groups.first()).toContainText(/\(\d+\)/);
  const rows = followed.getByRole("heading", { level: 4 });
  const links = followed.getByRole("link", { name: /^Web oficial/ });
  expect(await links.count()).toBe(await rows.count());
  const officialLinks = page.getByRole("link", { name: /^Web oficial/ });
  expect(await officialLinks.count()).toBeGreaterThan(5);
  await expect(officialLinks.first()).toHaveAttribute("href", /^https:\/\//);

  await openFilters(page);
  const filter = page.getByRole("group", { name: "Industria" });
  await filter.getByRole("button", { name: "Big Law" }).click();
  await expect(page.getByRole("heading", { level: 4, name: "Cuatrecasas" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 4, name: "Alantra" })).toHaveCount(0);
  await closeFilters(page);

  await page
    .getByRole("button", { name: /^Añadir a candidaturas/ })
    .first()
    .click();
  await expect(page.getByText("añadida a tus candidaturas.")).toBeVisible();

  await page.goto("/candidaturas");
  await expect(page.getByText("(calendario)").first()).toBeVisible();
});

test("calendario: Quitar filtros resets industry and watched-only filters", async ({ page }) => {
  await page.goto("/calendario");
  const reset = page.getByRole("button", { name: "Quitar filtros" });
  await expect(reset).toHaveCount(0);

  await openFilters(page);
  await page
    .getByRole("group", { name: "Industria" })
    .getByRole("button", { name: "Big Law" })
    .click();
  await expect(page).toHaveURL(/industria=big-law/);
  await expect(reset.last()).toBeVisible();
  await reset.last().click();

  await expect(page).not.toHaveURL(/industria=/);
  await expect(reset).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 4, name: "Cuatrecasas" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 4, name: "Alantra" }).first()).toBeVisible();

  // Follow a Big Law programme and enable "Ver solo seguidos".
  await page
    .getByRole("button", { name: /Avísame cuando abra \(Cuatrecasas/ })
    .first()
    .click();
  const onlyWatched = page.getByRole("button", { name: /^Ver solo seguidos/ });
  await expect(onlyWatched).toBeVisible();
  await onlyWatched.click();
  await expect(onlyWatched).toHaveAttribute("aria-pressed", "true");
  await expect(reset.first()).toBeVisible();

  // Combine with a different industry to trigger the watched-only empty state, then reset via empty state button.
  await openFilters(page);
  await page
    .getByRole("group", { name: "Industria" })
    .getByRole("button", { name: "Banca de inversión" })
    .click();
  await closeFilters(page);
  await expect(
    page.getByRole("heading", { level: 2, name: "Ningún programa seguido en esta industria" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Ver todos los programas" }).click();
  await expect(onlyWatched).toHaveAttribute("aria-pressed", "false");
  await expect(page).not.toHaveURL(/industria=/);
  await expect(reset).toHaveCount(0);

  // Re-enable "Ver solo seguidos" and reset via FilterBar "Quitar filtros".
  await onlyWatched.click();
  await expect(onlyWatched).toHaveAttribute("aria-pressed", "true");
  await expect(reset.first()).toBeVisible();
  await reset.first().click();
  await expect(onlyWatched).toHaveAttribute("aria-pressed", "false");
  await expect(reset).toHaveCount(0);
});

test("calendario fits a 375 px viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/calendario");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
