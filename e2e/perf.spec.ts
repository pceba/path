import { expect, test } from "@playwright/test";

// Lab-free performance proxies measured in the browser (no Lighthouse, no throttling), so the
// thresholds are loose on purpose: they catch regressions (a hero image without dimensions, a
// blocking script, a layout that jumps), not 100 ms drifts. Lighthouse CI (workflow
// lighthouse.yml) is the strict gate; scripts/bundle-budget.mjs gates the JS size.
// Mobile project only: one viewport is enough and the runs stay short.

const ROUTES = [
  "/",
  "/empezar",
  "/industrias",
  "/industrias/big-law",
  "/preparacion",
  "/diagnostico",
  "/encaje",
  "/ofertas",
  "/candidaturas",
  "/calendario",
];

// Known layout-shift offenders, with the budget they get until their owner fixes them
// (docs/audit/perf.md). Everything else must stay under 0.1.
const CLS_EXCEPTIONS: Record<string, number> = {
  // The footer is pushed down when the board hydrates (R8 finding, U7 owns the page).
  "/candidaturas": 0.3,
};

test.describe("performance proxies", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) > 500, "mobile project only");

  for (const route of ROUTES) {
    test(`${route}: LCP, CLS, long tasks and font preloads`, async ({ page }) => {
      await page.addInitScript(() => {
        const w = window as unknown as { __perf: { lcp: number; cls: number; tbt: number } };
        w.__perf = { lcp: 0, cls: 0, tbt: 0 };
        const observe = (type: string, cb: (e: PerformanceEntry) => void) => {
          try {
            new PerformanceObserver((l) => l.getEntries().forEach(cb)).observe({
              type,
              buffered: true,
            });
          } catch {
            /* entry type not supported: the metric stays 0 */
          }
        };
        observe("largest-contentful-paint", (e) => (w.__perf.lcp = e.startTime));
        observe("layout-shift", (e) => {
          const ls = e as PerformanceEntry & { value: number; hadRecentInput: boolean };
          if (!ls.hadRecentInput) w.__perf.cls += ls.value;
        });
        observe("longtask", (e) => (w.__perf.tbt += Math.max(0, e.duration - 50)));
      });

      await page.goto(route, { waitUntil: "load" });
      await page.waitForTimeout(1500);
      const m = await page.evaluate(
        () => (window as unknown as { __perf: { lcp: number; cls: number; tbt: number } }).__perf,
      );

      expect(m.lcp, "LCP (ms)").toBeLessThan(4000);
      expect(m.cls, "CLS").toBeLessThan(CLS_EXCEPTIONS[route] ?? 0.1);
      expect(m.tbt, "TBT approximation (ms)").toBeLessThan(600);

      // Only the sans face is preloaded: Geist Mono is small labels and numbers (see layout.tsx).
      const preloads = await page.locator('link[rel="preload"][as="font"]').count();
      expect(preloads, "font preloads").toBeLessThanOrEqual(1);
    });
  }
});
