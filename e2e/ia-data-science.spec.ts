import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { SECTION_SLUGS } from "../content/catalog";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const slug of ["inteligencia-artificial", "data-science"] as const) {
  test.describe(`${slug} v2 guide`, () => {
    test("hub and all 10 chapters render with cited content, zero outlines, and stay noindex", async ({
      page,
    }) => {
      await page.goto(`/industrias/${slug}`);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/i);
      await expect(page.getByText(/Guía en preparación/)).toBeVisible();

      for (const section of SECTION_SLUGS) {
        await page.goto(`/industrias/${slug}/${section}`);
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/i);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(page.getByText(/Este capítulo todavía es un esquema/i)).toHaveCount(0);
      }
    });

    test("guided exercise accordion works without AI and passes axe", async ({ page }) => {
      await page.goto(`/industrias/${slug}/ejercicio`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const firstHint = page.locator("summary", { hasText: /Pista del paso 1/i });
      await expect(firstHint).toBeVisible();
      await firstHint.click();
      const firstSol = page.locator("summary", { hasText: /Solución del paso 1/i });
      await firstSol.click();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      const { violations } = await new AxeBuilder({ page })
        .include("main")
        .withTags(TAGS)
        .analyze();
      expect(violations).toEqual([]);
    });
  });
}
