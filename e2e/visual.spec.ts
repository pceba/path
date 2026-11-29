// Visual regression: 12 key routes x 375/1280 x light/dark, first viewport of each page.
//
// Opt-in: run with `VISUAL=1 npx playwright test e2e/visual.spec.ts`. Baselines live in
// e2e/visual.spec.ts-snapshots/<platform>/ because font rasterisation differs between Windows,
// macOS and Linux, so CI (Linux) never compares Windows baselines. Update with `--update-snapshots`.
//
// /ofertas and /encaje need fictional postings: they use the fixture server (see
// e2e/data-path.spec.ts), overridable with VISUAL_FIXTURE_URL. Everything else uses BASE_URL.
import { expect, test } from "@playwright/test";

const FIXTURE = process.env.VISUAL_FIXTURE_URL ?? "http://localhost:3250";

const ROUTES: { slug: string; path: string; fixture?: boolean }[] = [
  { slug: "home", path: "/" },
  { slug: "industrias", path: "/industrias" },
  { slug: "guia-consultoria", path: "/industrias/consultoria" },
  { slug: "preparacion", path: "/preparacion" },
  { slug: "recursos", path: "/recursos" },
  { slug: "empezar", path: "/empezar" },
  { slug: "diagnostico", path: "/diagnostico" },
  { slug: "encaje", path: "/encaje", fixture: true },
  { slug: "candidaturas", path: "/candidaturas" },
  { slug: "calendario", path: "/calendario" },
  { slug: "practica", path: "/practica" },
  { slug: "ofertas", path: "/ofertas", fixture: true },
];

const VIEWPORTS = [
  { name: "375", width: 375, height: 812 },
  { name: "1280", width: 1280, height: 800 },
] as const;

test.describe("visual regression", () => {
  test.skip(
    !process.env.VISUAL,
    "set VISUAL=1 to compare screenshots (platform-specific baselines)",
  );

  for (const vp of VIEWPORTS) {
    for (const theme of ["light", "dark"] as const) {
      test.describe(`${vp.name} ${theme}`, () => {
        test.use({
          viewport: { width: vp.width, height: vp.height },
          colorScheme: theme,
          reducedMotion: "reduce",
          deviceScaleFactor: 1,
        });

        for (const route of ROUTES) {
          test(`${route.slug}`, async ({ page, baseURL }, info) => {
            // One browser project is enough: the viewport is set here, not by the project.
            test.skip(info.project.name !== "desktop", "viewport comes from this spec");
            await page.addInitScript((t) => {
              try {
                if (t === "dark") localStorage.setItem("theme", "dark");
                else localStorage.removeItem("theme");
              } catch {}
            }, theme);
            await page.goto((route.fixture ? FIXTURE : (baseURL ?? "")) + route.path, {
              waitUntil: "load",
            });
            await page.evaluate(() => document.fonts.ready);
            // Let one-shot reveals / count-ups settle (reduced motion makes them instant).
            await page.waitForTimeout(400);
            await expect(page).toHaveScreenshot(`${route.slug}-${vp.name}-${theme}.png`, {
              animations: "disabled",
              caret: "hide",
              maxDiffPixelRatio: 0.01,
              // Anything that depends on the clock: relative dates, "hace N días", counters.
              mask: [page.locator("time, [data-volatile]")],
            });
          });
        }
      });
    }
  }
});
