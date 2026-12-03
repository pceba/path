import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const LEGAL_PATHS = [
  "/legal/privacidad",
  "/legal/aviso-legal",
  "/legal/terminos",
  "/legal/cookies",
  "/legal/accesibilidad",
  "/legal/patrocinio",
] as const;

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "mobile", width: 375, height: 812 },
] as const;

for (const path of LEGAL_PATHS) {
  for (const viewport of VIEWPORTS) {
    test(`${path} renders cleanly and passes axe at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      await expect(page.getByText(/Versión \d{4}-\d{2}-\d{2}/)).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);

      const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      expect(results.violations).toEqual([]);

      if (process.env.LAUNCH_CHECK === "1") {
        const bodyText = await page.locator("body").innerText();
        expect(bodyText, `Unresolved placeholder found on ${path}`).not.toContain("{{");
      }
    });
  }
}

test("/legal/aviso-legal exposes the #seguridad anchor referenced by security.txt", async ({
  page,
}) => {
  await page.goto("/legal/aviso-legal#seguridad");
  await expect(page.locator("#seguridad")).toBeVisible();
});
