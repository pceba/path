import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ROUTE = "/consejo-editorial";
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

test.describe("Consejo editorial (/consejo-editorial)", () => {
  test("renders cleanly at desktop width with H1, patrocinio link, zero overflow, and no axe violations", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(ROUTE);

    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toBeVisible();
    await expect(h1).toContainText("Consejo editorial");

    const sponsorshipLink = page.locator('main a[href="/legal/patrocinio"]');
    await expect(sponsorshipLink).toBeVisible();

    const hasHorizontalScroll = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalScroll).toBe(false);

    const accessibilityScanResults = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test("renders cleanly at 375 px mobile width with zero horizontal overflow and no axe violations", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(ROUTE);

    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toBeVisible();

    const sponsorshipLink = page.locator('main a[href="/legal/patrocinio"]');
    await expect(sponsorshipLink).toBeVisible();

    const hasHorizontalScroll = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalScroll).toBe(false);

    const accessibilityScanResults = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
