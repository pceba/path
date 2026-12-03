import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test("contribuir: explains the ask without GitHub or open-source promises", async ({ page }) => {
  await page.goto("/contribuir");
  await expect(page.getByRole("heading", { level: 1, name: "Contribuir a Path" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Qué pedimos" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Licencia abierta" })).toBeVisible();
  await expect(page.locator("main").getByText(/código abierto/i)).toHaveCount(0);
  await expect(page.locator("main").getByText(/público en GitHub/i)).toHaveCount(0);
  await expect(page.locator('a[href*="github.com"]')).toHaveCount(0);

  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  if (contactEmail) {
    await expect(page.locator(`a[href^="mailto:${contactEmail}"]`).first()).toBeVisible();
  } else {
    await expect(
      page.getByText("Escríbenos desde la página de contacto que publicaremos en el lanzamiento."),
    ).toBeVisible();
  }

  await expect(page.locator("form")).toHaveCount(0);

  const axe = await new AxeBuilder({ page }).include("main").withTags(TAGS).analyze();
  expect(axe.violations).toEqual([]);
});

test("contribuir fits a 375 px viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/contribuir");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});
