import { expect, test } from "@playwright/test";
import { INDUSTRIES } from "../content/catalog";

test("compare two live guides side by side, with sources", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/industrias");
  const section = page.getByRole("region", { name: "Dos o tres industrias, lado a lado." });
  const table = section.getByTestId("compare-table");
  await expect(table).toBeVisible();
  await expect(table.getByRole("columnheader")).toHaveCount(2);
  await expect(table.getByRole("rowheader", { name: "Sueldo de entrada" })).toBeVisible();
  await expect(table.getByRole("link", { name: "Fuente: Sueldos" }).first()).toBeVisible();
  // Add an industry with no cited data yet: its values are dashes with the reason. The wording
  // belongs to `src/components/compare`, so the check only needs a reason, not its exact text.
  await section.getByRole("button", { name: "Private equity" }).click();
  await expect(table.getByRole("columnheader")).toHaveCount(3);
  await expect(table.getByText(/Guía en preparación|Sin datos citados/).first()).toBeVisible();
  // Three is the maximum: the remaining chips are disabled.
  await expect(section.getByRole("button", { name: "Big law" })).toBeDisabled();
  await expect(page.getByRole("link", { name: "Haz el test" })).toHaveAttribute(
    "href",
    "/diagnostico",
  );
});

test("a card's Comparar button opens the comparison in a dialog", async ({ page }) => {
  await page.goto("/industrias");
  await page.getByRole("button", { name: "Comparar Big law" }).click();
  const dialog = page.getByRole("dialog", { name: "Comparar Big law" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Big law", pressed: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("at 375 px the comparison is swipeable cards with no page scroll", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/industrias");
  const cards = page.getByTestId("compare-cards");
  await cards.scrollIntoViewIfNeeded();
  await expect(cards).toBeVisible();
  await expect(page.getByTestId("compare-table")).toBeHidden();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});

test("the map and the comparison list every industry in the catalogue, with no count in the copy", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/industrias");
  const map = page.getByRole("region", { name: "Industrias", exact: true });
  for (const i of INDUSTRIES) {
    await expect(map.locator(`a[href="/industrias/${i.slug}"]`)).toHaveCount(1);
    await expect(page.getByRole("button", { name: `Comparar ${i.title}` })).toBeVisible();
  }
  await expect(page.getByRole("heading", { level: 1 })).not.toContainText(/seis|6/i);
  // An industry the engine has no rules for yet still compares, with honest gaps.
  const section = page.getByRole("region", { name: "Dos o tres industrias, lado a lado." });
  await section.getByRole("button", { name: "Emprendimiento" }).click();
  await expect(
    section.getByTestId("compare-table").getByText("Sin datos citados").first(),
  ).toBeVisible();
});
