import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Axe (WCAG 2.2 AA) on every public route, in both Playwright projects (the site is light only).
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
    "ejercicio",
    "como-funciona",
    "el-trabajo",
    "empresas",
    "subsectores",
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
  "/preparacion/guias/entrevistas-de-caso",
  "/preparacion/cv",
  "/preparacion/cv/revisar",
  "/preparacion/ejercicios",
  "/preparacion/preguntas",
  "/preparacion/practica-ia",
  "/estudio",
  "/recursos",
  "/empezar",
  "/diagnostico",
  "/encaje",
  "/candidaturas",
  "/calendario",
  "/ofertas",
  "/eventos",
  "/alertas",
  "/comunidad",
  "/comunidad/preguntas",
  "/comunidad/practica-en-pareja",
  "/comunidad/asociaciones",
  "/comunidad/universidades",
  "/contribuir",
  "/comunidad/reto-path",
  "/consejo-editorial",
  "/para-empresas",
  "/legal/aviso-legal",
  "/legal/privacidad",
  "/legal/cookies",
  "/legal/terminos",
  "/entrar",
  "/cuenta",
  "/alertas/baja",
  "/no-existe",
];

test.describe("axe", () => {
  for (const route of ROUTES) {
    test(`${route}`, async ({ page }) => {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      // Let entrance animations (Reveal) settle so contrast is measured on final colours.
      await page.waitForTimeout(600);
      const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      const { violations: regionViolations } = await new AxeBuilder({ page })
        .withRules(["region"])
        .analyze();
      const summary = [...violations, ...regionViolations].map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ")),
      }));
      expect(summary, `axe violations on ${route}`).toEqual([]);

      const unnamedGenericContainers = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            "div[aria-label], div[aria-labelledby], span[aria-label], span[aria-labelledby]",
          ),
        ]
          .filter((el) => !el.getAttribute("role")?.trim())
          .map((el) => el.outerHTML.slice(0, 120)),
      );
      expect(
        unnamedGenericContainers,
        `generic <div>/<span> with aria-label or aria-labelledby without role on ${route}`,
      ).toEqual([]);
    });
  }
});

test.describe("keyboard and focus", () => {
  test("announcement is exposed as a named complementary landmark and disappears on dismiss", async ({
    page,
  }) => {
    await page.goto("/");
    const announcement = page.getByRole("complementary", { name: "Aviso destacado" });
    await expect(announcement).toBeVisible();
    await announcement.getByRole("button", { name: "Cerrar el aviso" }).click();
    await expect(announcement).toHaveCount(0);
  });

  test("dismissing announcement with Enter moves focus to the header brand link", async ({
    page,
  }) => {
    await page.goto("/");
    const announcement = page.getByRole("complementary", { name: "Aviso destacado" });
    await expect(announcement).toBeVisible();

    const closeBtn = announcement.getByRole("button", { name: "Cerrar el aviso" });
    await closeBtn.focus();
    await expect(closeBtn).toBeFocused();

    await page.keyboard.press("Enter");
    await expect(announcement).toHaveCount(0);

    const brandLink = page.getByRole("banner").getByRole("link", { name: "Path, inicio" });
    await expect(brandLink).toBeFocused();
  });

  test("navigating to /candidaturas hides announcement without stealing focus to the header", async ({
    page,
  }) => {
    await page.goto("/");
    const announcement = page.getByRole("complementary", { name: "Aviso destacado" });
    await expect(announcement).toBeVisible();

    await announcement.getByRole("link", { name: /Tracker de candidaturas/ }).click();
    await expect(page).toHaveURL(/\/candidaturas$/);
    await expect(announcement).toHaveCount(0);
    await expect(
      page.getByRole("banner").getByRole("link", { name: "Path, inicio" }),
    ).not.toBeFocused();
  });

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
    "/preparacion/practica-ia",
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
    await page.goto("/preparacion/practica-ia");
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

  test("logo wall primary links accept keyboard focus, copies stay unfocusable, and pause control stops motion", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");

    const wall = page.locator('section[aria-labelledby="empresas-titulo"]');
    const primaryLinks = wall.locator("ul:not([data-copy]) a");
    const duplicateLinks = wall.locator('ul[data-copy][aria-hidden="true"] a');
    const rows = wall.locator("[data-paused]");
    const firstTrack = wall.locator("ul:not([data-copy])").first().locator("..");

    expect(await primaryLinks.count()).toBeGreaterThan(0);
    expect(await duplicateLinks.count()).toBeGreaterThan(0);

    // Primary links are in the tab order; duplicate aria-hidden links stay unfocusable.
    const primaryTabIndexes = await primaryLinks.evaluateAll((els) =>
      els.map((el) => el.getAttribute("tabindex")),
    );
    expect(primaryTabIndexes.every((v) => v === null)).toBe(true);

    const duplicateTabIndexes = await duplicateLinks.evaluateAll((els) =>
      els.map((el) => el.getAttribute("tabindex")),
    );
    expect(duplicateTabIndexes.every((v) => v === "-1")).toBe(true);

    // Initially running when not hovered, focused, or paused.
    const pauseButton = wall.getByRole("button", { name: "Pausar movimiento" });
    await expect(pauseButton).toBeVisible();
    await expect(pauseButton).toHaveAttribute("aria-pressed", "false");
    await expect(rows).toHaveAttribute("data-paused", "false");
    await expect
      .poll(() => firstTrack.evaluate((el) => getComputedStyle(el).animationPlayState))
      .toBe("running");

    // Focusing a primary link pauses the marquee.
    const firstPrimary = primaryLinks.first();
    await firstPrimary.focus();
    await expect(firstPrimary).toBeFocused();
    await expect
      .poll(() => firstTrack.evaluate((el) => getComputedStyle(el).animationPlayState))
      .toBe("paused");

    // Moving focus to the pause button resumes motion until toggled.
    await pauseButton.focus();
    await expect(pauseButton).toBeFocused();
    await expect
      .poll(() => firstTrack.evaluate((el) => getComputedStyle(el).animationPlayState))
      .toBe("running");

    // Clicking the pause toggle sets aria-pressed, updates the label, sets data-paused, and pauses .track.
    await pauseButton.click();
    const resumeButton = wall.getByRole("button", { name: "Reanudar movimiento" });
    await expect(resumeButton).toBeVisible();
    await expect(resumeButton).toHaveAttribute("aria-pressed", "true");
    await expect(rows).toHaveAttribute("data-paused", "true");
    await expect
      .poll(() => firstTrack.evaluate((el) => getComputedStyle(el).animationPlayState))
      .toBe("paused");

    // Clicking again resumes motion.
    await resumeButton.click();
    await expect(pauseButton).toBeVisible();
    await expect(pauseButton).toHaveAttribute("aria-pressed", "false");
    await expect(rows).toHaveAttribute("data-paused", "false");
    await expect
      .poll(() => firstTrack.evaluate((el) => getComputedStyle(el).animationPlayState))
      .toBe("running");
  });

  test("logo wall hides pause button when prefers-reduced-motion is reduce", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const wall = page.locator('section[aria-labelledby="empresas-titulo"]');
    await expect(
      wall.getByRole("button", { name: /Pausar movimiento|Reanudar movimiento/ }),
    ).toBeHidden();
  });
});
