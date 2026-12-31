import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openFilters } from "./helpers";

/**
 * Axe (WCAG 2.2 AA) on the OPEN states the route scan in a11y.spec.ts cannot see: mobile menu,
 * desktop dropdown, command palette, every Dialog / Sheet (centred on desktop, bottom sheet at
 * 375 px), sources drawer, filter sheet, the Oportunidades sheet, toasts, the tracker form and the
 * undo bar. Both Playwright projects. Zero violations of any impact.
 *
 * Reduced motion is on so enter animations (fade, slide) are finished when axe measures colours.
 */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function expectClean(page: Page, label: string) {
  await page.waitForTimeout(150);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.slice(0, 4).map((n) => n.target.join(" ")),
  }));
  expect(summary, `axe violations: ${label}`).toEqual([]);
}

/** Every open <dialog> must be named, and it must be the only modal in the top layer. */
async function expectNamedModal(page: Page, name: string | RegExp) {
  const dialog = page.getByRole("dialog", { name });
  await expect(dialog).toBeVisible();
  await expect(page.locator("dialog[open]")).toHaveCount(1);
  return dialog;
}

test.describe(`open states`, () => {
  test.use({ reducedMotion: "reduce" });

  test("mobile menu (modal dialog)", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone only");
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Menú", exact: true });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toHaveAttribute("aria-controls", "menu-movil");
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const menu = await expectNamedModal(page, "Menú principal");
    await expect(menu).toHaveId("menu-movil");
    await expect(menu.getByRole("navigation", { name: "Principal (móvil)" })).toBeVisible();
    await expect(page.locator("#menu-movil :focus")).toHaveCount(1);

    // Tabbing past all controls stays trapped in #menu-movil and never reaches background controls.
    const tabbableCount = await menu.locator("a[href], button:not([disabled])").count();
    for (let i = 0; i < tabbableCount + 2; i++) {
      await page.keyboard.press("Tab");
      const escapedToBackground = await page.evaluate(() => {
        const active = document.activeElement;
        const dialog = document.getElementById("menu-movil");
        return active !== null && active !== document.body && !dialog?.contains(active);
      });
      expect(escapedToBackground, `Tab step ${i + 1} escaped to background`).toBe(false);
    }
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator("#menu-movil :focus")).toHaveCount(1);

    await expectClean(page, `mobile menu`);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  });

  test("desktop dropdown menus, each of the four pillars", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop only");
    await page.goto("/");
    const triggers = page
      .getByRole("navigation", { name: "Principal" })
      .locator("button[aria-expanded]");
    await expect(triggers).toHaveCount(4);
    for (let n = 0; n < 4; n++) {
      const trigger = triggers.nth(n);
      await trigger.click();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(page.locator(`#${await trigger.getAttribute("aria-controls")}`)).toBeVisible();
      await expectClean(page, `desktop dropdown ${n + 1}`);
      await page.keyboard.press("Escape");
    }
  });

  test("command palette: results", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("ControlOrMeta+k");
    const input = page.getByRole("combobox", { name: /Buscar industrias/ });
    await expect(input).toBeFocused();
    await expectNamedModal(page, "Buscar en Path");
    await input.fill("big");
    await expect(page.getByRole("option").first()).toBeVisible();
    await expectClean(page, `palette with results`);
  });

  // Needs I2's fix in nav/CommandPalette.tsx: the empty message sat inside role=listbox
  // (aria-required-children, critical). Kept as its own test so the results case stays green.
  test("command palette: empty state", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("ControlOrMeta+k");
    const input = page.getByRole("combobox", { name: /Buscar industrias/ });
    await input.fill("zzzzqqq");
    await expect(page.getByRole("status").filter({ hasText: /\S/ }).first()).toBeVisible();
    await expectClean(page, `palette empty`);
  });

  test("compare dialog on /industrias", async ({ page }) => {
    await page.goto("/industrias");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Comparar Big law" }).click();
    await expectNamedModal(page, "Comparar Big law");
    await expectClean(page, `compare dialog`);
  });

  test("Oportunidades sheet in the bottom bar", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone only");
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page
      .getByRole("navigation", { name: "Barra inferior" })
      .getByRole("button", { name: "Oportunidades" })
      .click();
    const sheet = await expectNamedModal(page, "Oportunidades");
    await expect(sheet.getByRole("link").first()).toBeVisible();
    await expectClean(page, `Oportunidades sheet`);
  });

  test("sources drawer on a guide section", async ({ page }) => {
    await page.goto("/industrias/banca-de-inversion/sueldos");
    await page.waitForLoadState("networkidle");
    await page
      .getByRole("button", { name: /^Ver (la|las \d+) fuentes?$/ })
      .first()
      .click();
    await expectNamedModal(page, /^Fuentes/);
    await expectClean(page, `sources drawer`);
  });

  test("calendario: heading order and timeline semantics", async ({ page, isMobile }) => {
    await page.goto("/calendario");
    await page.waitForLoadState("networkidle");
    await expectClean(page, `calendario (${isMobile ? "mobile" : "desktop"})`);

    // axe's heading-order rule is tagged best-practice rather than wcag2*, so check it explicitly.
    const { violations: headingViolations } = await new AxeBuilder({ page })
      .withRules(["heading-order"])
      .analyze();
    expect(headingViolations, "heading-order violations on /calendario").toEqual([]);

    const emptyHeading = page.getByRole("heading", {
      level: 2,
      name: "Aún no hay fechas publicadas",
    });
    const timeline = page.getByRole("table", { name: "Calendario de 12 meses" });

    if ((await timeline.count()) > 0 && !isMobile) {
      await expect(timeline).toHaveAttribute("aria-colcount", "13");
      const cells = timeline.locator('[role="cell"]');
      const cellCount = await cells.count();
      expect(cellCount).toBeGreaterThan(0);
      for (let i = 0; i < cellCount; i++) {
        await expect(cells.nth(i)).toHaveAttribute("aria-colspan", "12");
      }
      const bars = timeline.locator('[role="cell"] > span[title]');
      const barCount = await bars.count();
      for (let i = 0; i < barCount; i++) {
        const bar = bars.nth(i);
        await expect(bar.locator(".sr-only")).not.toBeEmpty();
        const box = await bar.boundingBox();
        expect(box?.height).toBeCloseTo(12, 0);
      }
    } else if ((await emptyHeading.count()) > 0) {
      await expect(emptyHeading).toBeVisible();
    }
  });

  test("filter sheet (phone) on /calendario", async ({ page, isMobile }) => {
    test.skip(!isMobile, "the filters are a sheet below 40 rem only");
    await page.goto("/calendario");
    await page.waitForLoadState("networkidle");
    await openFilters(page);
    await expectNamedModal(page, /^Filtros/);
    await expectClean(page, `filter sheet`);
  });

  test("toast after adding a programme to the tracker", async ({ page }) => {
    await page.goto("/calendario");
    await page.waitForLoadState("networkidle");
    await page
      .getByRole("button", { name: /^Añadir a candidaturas/ })
      .first()
      .click();
    const region = page.getByRole("region", { name: "Avisos" });
    await expect(region).toContainText("candidaturas");
    await expect(region.getByRole("button", { name: "Cerrar aviso" })).toBeVisible();
    await expectClean(page, `toast`);
  });

  test("stacked toasts stay opaque with AA contrast and pause on hover or focus", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/calendario");
    await page.waitForLoadState("networkidle");

    const buttons = page.getByRole("button", { name: /^Añadir a candidaturas/ });
    for (let i = 0; i < 3; i++) {
      await buttons.nth(i).click();
    }

    const region = page.getByRole("region", { name: "Avisos" });
    const toasts = region.locator("> div");
    await expect(toasts).toHaveCount(3);

    // Every visible stacked toast (depths 0, 1, 2) stays fully opaque.
    const opacities = await toasts.evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).opacity),
    );
    expect(opacities).toEqual(["1", "1", "1"]);
    await expectClean(page, `stacked toasts`);

    // Dismiss existing toasts, then verify pause/resume timing deterministically with a fake clock.
    for (let i = 0; i < 3; i++) {
      await region.getByRole("button", { name: "Cerrar aviso" }).first().click();
    }
    await expect(toasts).toHaveCount(0);

    await page.clock.install();
    await buttons.nth(3).click();
    await expect(toasts).toHaveCount(1);

    // Pause on keyboard focus of the dismiss button beyond the 6000ms auto-dismiss window.
    await page.clock.runFor(2000);
    const closeBtn = region.getByRole("button", { name: "Cerrar aviso" }).first();
    await closeBtn.focus();
    await page.clock.runFor(10000);
    await expect(toasts).toHaveCount(1);

    // On desktop, hovering also keeps timers paused even after focus leaves.
    if (!isMobile) {
      await toasts.first().hover();
      await closeBtn.evaluate((el) => (el as HTMLElement).blur());
      await page.clock.runFor(10000);
      await expect(toasts).toHaveCount(1);
      await page.mouse.move(0, 0);
    } else {
      await closeBtn.evaluate((el) => (el as HTMLElement).blur());
    }

    // Remaining time (~4000ms) resumes and dismisses the toast cleanly.
    await page.clock.runFor(3500);
    await expect(toasts).toHaveCount(1);
    await page.clock.runFor(1000);
    await expect(toasts).toHaveCount(0);
  });

  test("tracker: open form, then the undo bar after a delete", async ({ page }) => {
    await page.goto("/candidaturas");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Añadir la primera" }).click();
    await expect(page.locator("form[aria-labelledby=tracker-form-title]")).toBeVisible();
    await expectClean(page, `tracker form`);

    await page.getByLabel("Empresa *").fill("Empresa ficticia");
    await page.getByRole("button", { name: "Guardar", exact: true }).click();
    await expect(page.getByTestId("application")).toHaveCount(1);
    await expectClean(page, `tracker board with one card`);

    await page.getByRole("button", { name: "Editar Empresa ficticia" }).click();
    await page.getByRole("button", { name: "Eliminar", exact: true }).click();
    await page.getByRole("button", { name: "Sí, eliminar" }).click();
    const undoStatus = page.getByRole("status").filter({ hasText: "Has eliminado" });
    await expect(undoStatus).toBeVisible();
    await expect(page.getByRole("button", { name: "Deshacer" })).toBeFocused();
    const closeBtn = page.getByRole("button", { name: "Cerrar aviso" });
    await expect(closeBtn).toBeVisible();
    await expectClean(page, `tracker undo bar`);
    await closeBtn.click();
    await expect(undoStatus).toBeHidden();
  });
});

// The posting-detail dialog needs rows, so it runs on the fixture server (fictional postings from
// e2e/mock-postgrest.mjs, see playwright.config.ts). `FIXTURE_URL` points it elsewhere, e.g. when
// BASE_URL is set and another session already holds the default port.
const FIXTURE_URL =
  process.env.FIXTURE_URL ?? (process.env.BASE_URL ? "" : "http://localhost:3250");

test.describe(`posting dialog`, () => {
  test.skip(!FIXTURE_URL, "needs the fixture server (set FIXTURE_URL)");
  test.use({ baseURL: FIXTURE_URL || undefined, reducedMotion: "reduce" });

  test("opens from a card, is named, axe-clean, and Escape returns focus to the card", async ({
    page,
  }) => {
    await page.goto("/ofertas");
    await page.waitForLoadState("networkidle");
    const opener = page.getByRole("button", { name: "Business Analyst Intern" }).first();
    await opener.click();
    const dialog = await expectNamedModal(page, "Business Analyst Intern");
    await expect(
      dialog.getByRole("link", { name: /Ver el anuncio original|Solicitar/ }),
    ).toBeVisible();
    await expectClean(page, `posting dialog`);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });
});
