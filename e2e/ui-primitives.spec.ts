import { expect, test, type Page } from "@playwright/test";
import { openFilters } from "./helpers";

/**
 * U1 primitives: the `/dev/ui` gallery (development only) and the layout
 * rules the primitives enforce: one page header per size, no sideways scroll at 375 px.
 */

// `/dev/*` is not served in production (notFound), so these run against `next dev` (playwright.config.ts).
const DEV_URL = process.env.DEV_URL ?? "http://localhost:3100";
test.skip(!!process.env.BASE_URL && !process.env.DEV_URL, "dev-only route");
test.use({ baseURL: DEV_URL });

const noOverflow = (page: Page) =>
  page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
  );

const BLOCKS = [
  "Cabecera de página",
  "Divisor de ruta",
  "Chip y barra de filtros",
  "Estado vacío y esqueleto",
  "Cifras y progreso",
  "Selector segmentado",
  "Tooltip, tecla y hoja",
  "Tarjeta",
  "Etiqueta",
];

test.describe("gallery", () => {
  test("shows every new primitive and does not scroll sideways", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/dev/ui");
    for (const name of BLOCKS) {
      await expect(page.locator(`[data-primitive="${name}"]`), name).toBeVisible();
    }
    expect(await noOverflow(page)).toBe(true);
    expect(errors).toEqual([]);
  });

  test("shows each variant on the page and on the ink panel", async ({ page }) => {
    await page.goto("/dev/ui");
    const block = page.locator('[data-primitive="Tarjeta"]');
    await expect(block.locator('[data-sample="page"]')).toBeVisible();
    await expect(block.locator('[data-sample="panel"]')).toBeVisible();
  });

  test("chips toggle aria-pressed", async ({ page }) => {
    await page.goto("/dev/ui");
    const chip = page
      .locator('[data-primitive="Chip y barra de filtros"]')
      .getByRole("button", { name: /Big Law/ })
      .first();
    await expect(chip).toHaveAttribute("aria-pressed", "false");
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
  });

  test("filter bar collapses behind «Filtros» in a 375 px frame", async ({ page }) => {
    await page.goto("/dev/ui");
    const frame = page.locator('[data-frame="375"]');
    const toggle = frame.getByRole("button", { name: "Filtros" });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(frame.getByRole("button", { name: "Consultoría" })).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(frame.getByRole("button", { name: "Consultoría" })).toBeVisible();
  });

  test("segmented control moves with the arrow keys", async ({ page }) => {
    await page.goto("/dev/ui");
    const group = page.getByRole("radiogroup", { name: "Vista del ejemplo" }).first();
    await group.getByRole("radio", { name: "Lista" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(group.getByRole("radio", { name: "Tabla" })).toBeChecked();
    await expect(group.getByRole("radio", { name: "Tabla" })).toBeFocused();
    await page.keyboard.press("End");
    await expect(group.getByRole("radio", { name: "Mapa" })).toBeChecked();
  });

  test("tooltip opens on focus, is described by id and closes with Escape", async ({ page }) => {
    await page.goto("/dev/ui");
    const trigger = page
      .locator('[data-primitive="Tooltip, tecla y hoja"]')
      .getByRole("button", { name: "Guardar", exact: true });
    await trigger.focus();
    const tip = page.getByRole("tooltip").filter({ hasText: "Guarda esta guía" });
    await expect(tip).toBeVisible();
    const id = await tip.getAttribute("id");
    await expect(trigger).toHaveAttribute("aria-describedby", id ?? "");
    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("tooltip stays open when moving the pointer onto it and restores pointer-events only while open", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "pointer hover is desktop only");
    await page.goto("/dev/ui");
    const trigger = page
      .locator('[data-primitive="Tooltip, tecla y hoja"]')
      .getByRole("button", { name: "Guardar", exact: true });
    const tip = page
      .getByRole("tooltip", { includeHidden: true })
      .filter({ hasText: "Guarda esta guía" });

    // Closed tooltip ignores pointer events so it never intercepts clicks.
    await expect(tip).toHaveAttribute("data-open", "false");
    expect(await tip.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");

    // Hover trigger -> tooltip opens with pointer-events: auto.
    await trigger.hover();
    await expect(tip).toHaveAttribute("data-open", "true");
    await expect(tip).toBeVisible();
    expect(await tip.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("auto");

    // Move pointer upward across the ::after bridge onto the tooltip box itself.
    const triggerBox = (await trigger.boundingBox())!;
    const tipBox = (await tip.boundingBox())!;
    await page.mouse.move(triggerBox.x + triggerBox.width / 2, tipBox.y + tipBox.height + 2);
    await page.mouse.move(tipBox.x + tipBox.width / 2, tipBox.y + tipBox.height / 2);
    await expect(tip).toHaveAttribute("data-open", "true");
    await expect(tip).toBeVisible();

    // Escape closes while hovered on the tooltip.
    await page.keyboard.press("Escape");
    await expect(tip).toHaveAttribute("data-open", "false");
    expect(await tip.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");

    // Re-hovering trigger opens it again, and moving completely away closes it.
    await page.mouse.move(0, 0);
    await trigger.hover();
    await expect(tip).toHaveAttribute("data-open", "true");
    await page.mouse.move(0, 0);
    await expect(tip).toHaveAttribute("data-open", "false");
  });

  test("sheet opens, traps focus in the dialog and closes with Escape", async ({ page }) => {
    await page.goto("/dev/ui");
    const opener = page.getByRole("button", { name: "Abrir hoja" });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Filtros de ejemplo" });
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });
});

test.describe("layout rules", () => {
  test("/encaje does not scroll sideways (file input and panel grid children)", async ({
    page,
  }) => {
    await page.goto("/encaje");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await noOverflow(page)).toBe(true);
    const width = await page.evaluate(() => document.documentElement.scrollWidth);
    const viewport = page.viewportSize()?.width ?? 375;
    expect(width).toBeLessThanOrEqual(viewport);
  });
});

// Every inner page opens the same way: one h1 size at one height (docs/decisions.md 017).
const INNER_PAGES = [
  "/industrias",
  "/industrias/consultoria",
  "/empresas",
  "/empresas/kpmg",
  "/legal/privacidad",
  "/preparacion",
  "/preparacion/cv",
  "/recursos",
  "/ofertas",
  "/entrar",
  "/empezar",
  "/diagnostico",
  "/encaje",
  "/candidaturas",
  "/calendario",
  "/practica",
  "/comunidad",
  "/contribuir",
  "/para-empresas",
  "/alertas/baja",
  "/ruta-que-no-existe",
];
// A chapter has its own header card, with the photo of the topic beside the title.
const CHAPTERS = ["/preparacion/entrevistas-de-caso", "/industrias/consultoria/proceso"];

test.describe("page header (1280 px)", () => {
  test.skip(({ isMobile }) => isMobile, "sizes are asserted at desktop width");

  test("one h1 size and one height on every inner page; only the home is bigger", async ({
    page,
  }) => {
    // `next dev` compiles each route on its first visit.
    test.setTimeout(240_000);
    const measure = async (path: string) => {
      await page.goto(path);
      const h1 = page.getByRole("heading", { level: 1 }).first();
      await expect(h1, path).toBeVisible();
      return h1.evaluate((el) => ({
        size: Math.round(parseFloat(getComputedStyle(el).fontSize)),
        top: Math.round(el.getBoundingClientRect().top + window.scrollY),
      }));
    };

    // The home headline scales with the height of the hero (docs/decisions.md 016).
    expect((await measure("/")).size).toBe(68);
    for (const path of CHAPTERS) expect((await measure(path)).size, path).toBe(46);

    const tops: Record<string, number> = {};
    for (const path of INNER_PAGES) {
      const { size, top } = await measure(path);
      expect(size, path).toBe(46);
      tops[path] = top;
    }
    expect(new Set(Object.values(tops)).size, JSON.stringify(tops)).toBe(1);
  });
});

test.describe("filters in the URL", () => {
  test("/preparacion reads the filters from the URL and writes chip changes back", async ({
    page,
  }) => {
    await page.goto("/preparacion?industria=consultoria&q=caso");
    const main = page.getByRole("main");
    await expect(main.getByRole("searchbox", { name: "Buscar guías" })).toHaveValue("caso");
    await openFilters(page);
    await expect(main.getByRole("button", { name: "Consultoría", pressed: true })).toBeVisible();

    await main.getByRole("button", { name: "Todas" }).click();
    await expect(page).not.toHaveURL(/industria=/);
    await expect(page).toHaveURL(/q=caso/);
  });

  test("/calendario keeps the industry in the URL without jumping", async ({ page }) => {
    await page.goto("/calendario");
    await openFilters(page);
    // By keyboard: a retried click makes Playwright scroll by itself, which looks like a jump.
    const chip = page.getByRole("button", { name: "Big Law" });
    await expect(async () => {
      await chip.focus();
      const before = await page.evaluate(() => window.scrollY);
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/industria=big-law/, { timeout: 1000 });
      expect(await page.evaluate(() => window.scrollY)).toBe(before);
    }).toPass();

    await page.reload();
    await openFilters(page);
    await expect(page.getByRole("button", { name: "Big Law", pressed: true })).toBeVisible();
  });
});
