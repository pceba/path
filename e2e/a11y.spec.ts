import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Axe (WCAG 2.2 AA) on every public route, light and dark, in both Playwright projects.
 * Theme is forced the way a visitor would: the stored "theme" key plus the matching colour scheme.
 */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const SECTIONS: Record<string, string[]> = {
  "banca-de-inversion": [
    "como-funciona",
    "el-trabajo",
    "empresas",
    "personas",
    "proceso",
    "recursos",
    "sueldos",
  ],
  "big-law": [
    "como-funciona",
    "el-trabajo",
    "empresas",
    "personas",
    "proceso",
    "recursos",
    "sueldos",
  ],
  consultoria: [
    "caso-practico",
    "como-funciona",
    "el-trabajo",
    "empresas",
    "estrategia",
    "personas",
    "proceso",
    "recursos",
  ],
};
const ROUTES = [
  "/",
  "/industrias",
  ...Object.entries(SECTIONS).flatMap(([i, secs]) => [
    `/industrias/${i}`,
    ...secs.map((s) => `/industrias/${i}/${s}`),
  ]),
  "/preparacion",
  "/preparacion/entrevistas-de-caso",
  "/recursos",
  "/empezar",
  "/diagnostico",
  "/encaje",
  "/candidaturas",
  "/calendario",
  "/practica",
  "/ofertas",
  "/contribuir",
  "/legal/aviso-legal",
  "/legal/privacidad",
  "/legal/cookies",
  "/legal/terminos",
  "/entrar",
  "/cuenta",
  "/alertas/baja",
  "/no-existe",
];

for (const theme of ["light", "dark"] as const) {
  test.describe(`axe ${theme}`, () => {
    test.use({ colorScheme: theme });
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => {
        try {
          if (t === "dark") localStorage.setItem("theme", "dark");
          else localStorage.removeItem("theme");
        } catch {}
      }, theme);
    });

    for (const route of ROUTES) {
      test(`${route}`, async ({ page }) => {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        // Let entrance animations (Reveal) settle so contrast is measured on final colours.
        await page.waitForTimeout(600);
        const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        const summary = violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ")),
        }));
        expect(summary, `axe violations on ${route} (${theme})`).toEqual([]);
      });
    }
  });
}

test.describe("keyboard and focus", () => {
  test("skip link is the first tab stop and moves focus to the main landmark", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Saltar al contenido" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#contenido$/);
  });

  for (const route of [
    "/",
    "/industrias",
    "/diagnostico",
    "/practica",
    "/candidaturas",
    "/ofertas",
  ]) {
    test(`no positive tabindex on ${route}`, async ({ page }) => {
      await page.goto(route);
      const positive = await page.evaluate(() =>
        [...document.querySelectorAll("[tabindex]")]
          .filter((el) => Number(el.getAttribute("tabindex")) > 0)
          .map((el) => el.outerHTML.slice(0, 80)),
      );
      expect(positive).toEqual([]);
    });
  }

  test("a focused control always has a visible focus indicator", async ({ page }) => {
    await page.goto("/");
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      const ok = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return true;
        const s = getComputedStyle(el);
        const outline = s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
        return outline || s.boxShadow !== "none";
      });
      expect(ok).toBe(true);
    }
  });

  test("dialog traps focus, closes with Escape and returns focus to its opener", async ({
    page,
  }) => {
    await page.goto("/industrias");
    const opener = page.getByRole("button", { name: "Comparar Big law" });
    await opener.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Comparar Big law" });
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 25; i++) {
      await page.keyboard.press("Tab");
      // A native modal dialog may hand Tab to the browser chrome (activeElement becomes <body>),
      // but focus must never land on page content behind it.
      const inside = await page.evaluate(
        () =>
          document.activeElement === document.body ||
          !!document.activeElement?.closest("dialog[open]"),
      );
      expect(inside).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("the quiz is reachable and answerable from the keyboard", async ({ page }) => {
    await page.goto("/diagnostico");
    await page.getByRole("radio").first().focus();
    await expect(page.getByRole("radio").first()).toBeFocused();
    await page.keyboard.press("Space");
    await expect(page.getByRole("radio").first()).toBeChecked();
  });

  test("every practice form control has an accessible name", async ({ page }) => {
    await page.goto("/practica");
    const unnamed = await page.evaluate(() =>
      [...document.querySelectorAll("main input, main select, main textarea")]
        .filter((el) => {
          const e = el as HTMLInputElement;
          if (e.type === "hidden") return false;
          return !(
            e.labels?.length ||
            e.getAttribute("aria-label") ||
            e.getAttribute("aria-labelledby")
          );
        })
        .map((el) => el.outerHTML.slice(0, 80)),
    );
    expect(unnamed).toEqual([]);
  });
});
