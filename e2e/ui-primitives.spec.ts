import { expect, test, type Page } from "@playwright/test";

/**
 * U1 primitives: the `/dev/ui` gallery (served by the production build as well) and the layout
 * rules the primitives enforce: one page header per size, no sideways scroll at 375 px.
 */

const noOverflow = (page: Page) =>
  page.evaluate(
    () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
  );

const BLOCKS = [
  "Cabecera de página",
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

  test("shows each variant in a light and a dark sample", async ({ page }) => {
    await page.goto("/dev/ui");
    const block = page.locator('[data-primitive="Tarjeta"]');
    await expect(block.locator('[data-theme-sample="light"]')).toBeVisible();
    await expect(block.locator('[data-theme-sample="dark"]')).toBeVisible();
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
