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

test("calendario fits a 375 px viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/calendario");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
