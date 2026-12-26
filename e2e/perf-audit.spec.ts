import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const KEY_ROUTES = [
  "/",
  "/industrias/consultoria",
  "/encaje",
  "/preparacion/ejercicios",
  "/ofertas",
  "/calendario",
] as const;

test.describe("Performance, CLS, and WCAG 2.2 AA audit on key routes", () => {
  for (const route of KEY_ROUTES) {
    test(`${route}: zero console errors, low CLS, zero horizontal overflow, and axe-clean`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));

      await page.addInitScript(() => {
        (window as unknown as { __cls: number }).__cls = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as Array<
            PerformanceEntry & { value?: number; hadRecentInput?: boolean }
          >) {
            if (!entry.hadRecentInput && typeof entry.value === "number") {
              (window as unknown as { __cls: number }).__cls += entry.value;
            }
          }
        }).observe({ type: "layout-shift", buffered: true });
      });

      await page.goto(route, { waitUntil: "networkidle" });

      const metrics = await page.evaluate(() => ({
        cls: (window as unknown as { __cls?: number }).__cls ?? 0,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        brokenImages: Array.from(document.images).filter(
          (img) => img.complete && img.naturalWidth === 0,
        ).length,
      }));

      expect(errors).toEqual([]);
      expect(metrics.overflow).toBe(false);
      expect(metrics.brokenImages).toBe(0);
      expect(metrics.cls).toBeLessThanOrEqual(0.05);

      const axe = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(axe.violations).toEqual([]);
    });
  }
});
