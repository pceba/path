import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openFilters } from "./helpers";

/**
 * Axe (WCAG 2.2 AA) on the OPEN states the route scan in a11y.spec.ts cannot see: mobile menu,
 * desktop dropdown, command palette, every Dialog / Sheet (centred on desktop, bottom sheet at
 * 375 px), sources drawer, filter sheet, the Herramientas sheet, toasts, the tracker form and the
 * undo bar. Light and dark, both Playwright projects. Zero violations of any impact.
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

for (const theme of ["light", "dark"] as const) {
  test.describe(`open states ${theme}`, () => {
    test.use({ colorScheme: theme, reducedMotion: "reduce" });
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => {
        try {
          if (t === "dark") localStorage.setItem("theme", "dark");
          else localStorage.removeItem("theme");
        } catch {}
      }, theme);
    });

    test("mobile menu (popover)", async ({ page, isMobile }) => {
      test.skip(!isMobile, "phone only");
      await page.goto("/");
      await page.getByRole("button", { name: "Menú" }).click();
      const menu = page.locator("#menu-movil");
      await expect(menu).toBeVisible();
      await expect(menu.getByRole("navigation", { name: "Principal (móvil)" })).toBeVisible();
      await expectClean(page, `mobile menu (${theme})`);
    });

    test("desktop dropdown menu", async ({ page, isMobile }) => {
      test.skip(isMobile, "desktop only");
      await page.goto("/");
      const trigger = page
        .getByRole("navigation", { name: "Principal" })
        .locator("button[aria-expanded]")
        .first();
      await trigger.click();
      await expect(trigger).toHaveAttribute("aria-expanded", "true");
      await expect(page.locator(`#${await trigger.getAttribute("aria-controls")}`)).toBeVisible();
      await expectClean(page, `desktop dropdown (${theme})`);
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
      await expectClean(page, `palette with results (${theme})`);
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
      await expectClean(page, `palette empty (${theme})`);
    });

    test("compare dialog on /industrias", async ({ page }) => {
      await page.goto("/industrias");
      await page.waitForLoadState("networkidle");
      await page.getByRole("button", { name: "Comparar Big law" }).click();
      await expectNamedModal(page, "Comparar Big law");
      await expectClean(page, `compare dialog (${theme})`);
    });

    test("Herramientas sheet in the bottom bar", async ({ page, isMobile }) => {
      test.skip(!isMobile, "phone only");
      await page.goto("/");
      await page.waitForLoadState("networkidle");
      await page
        .getByRole("navigation", { name: "Barra inferior" })
        .getByRole("button", { name: "Herramientas" })
        .click();
      const sheet = await expectNamedModal(page, "Herramientas");
      await expect(sheet.getByRole("link").first()).toBeVisible();
      await expectClean(page, `Herramientas sheet (${theme})`);
    });

    test("sources drawer on a guide section", async ({ page }) => {
      await page.goto("/industrias/banca-de-inversion/sueldos");
      await page.waitForLoadState("networkidle");
      await page
        .getByRole("button", { name: /^Ver (la|las \d+) fuentes?$/ })
        .first()
        .click();
      await expectNamedModal(page, /^Fuentes/);
      await expectClean(page, `sources drawer (${theme})`);
    });

    test("filter sheet (phone) on /calendario", async ({ page, isMobile }) => {
      test.skip(!isMobile, "the filters are a sheet below 40 rem only");
      await page.goto("/calendario");
      await page.waitForLoadState("networkidle");
      await openFilters(page);
      await expectNamedModal(page, /^Filtros/);
      await expectClean(page, `filter sheet (${theme})`);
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
      await expectClean(page, `toast (${theme})`);
    });

    test("tracker: open form, then the undo bar after a delete", async ({ page }) => {
      await page.goto("/candidaturas");
      await page.waitForLoadState("networkidle");
      await page.getByRole("button", { name: "Añadir la primera" }).click();
      await expect(page.locator("form[aria-labelledby=tracker-form-title]")).toBeVisible();
      await expectClean(page, `tracker form (${theme})`);

      await page.getByLabel("Empresa *").fill("Empresa ficticia");
      await page.getByRole("button", { name: "Guardar", exact: true }).click();
      await expect(page.getByTestId("application")).toHaveCount(1);
      await expectClean(page, `tracker board with one card (${theme})`);

      await page.getByRole("button", { name: "Editar Empresa ficticia" }).click();
      await page.getByRole("button", { name: "Eliminar", exact: true }).click();
      await page.getByRole("button", { name: "Sí, eliminar" }).click();
      await expect(page.getByRole("status").filter({ hasText: "Has eliminado" })).toBeVisible();
      await expectClean(page, `tracker undo bar (${theme})`);
    });
  });
}

// The posting-detail dialog needs rows, so it runs on the fixture server (fictional postings from
// e2e/mock-postgrest.mjs, see playwright.config.ts). `FIXTURE_URL` points it elsewhere, e.g. when
// BASE_URL is set and another session already holds the default port.
const FIXTURE_URL =
  process.env.FIXTURE_URL ?? (process.env.BASE_URL ? "" : "http://localhost:3250");

for (const theme of ["light", "dark"] as const) {
  test.describe(`posting dialog ${theme}`, () => {
    test.skip(!FIXTURE_URL, "needs the fixture server (set FIXTURE_URL)");
    test.use({ baseURL: FIXTURE_URL || undefined, colorScheme: theme, reducedMotion: "reduce" });
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((t) => {
        try {
          if (t === "dark") localStorage.setItem("theme", "dark");
          else localStorage.removeItem("theme");
        } catch {}
      }, theme);
    });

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
      await expectClean(page, `posting dialog (${theme})`);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
    });
  });
}
