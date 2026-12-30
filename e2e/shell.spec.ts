import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * I2 shell integration: the fixed layers of the page (phone bottom bar, sticky page action,
 * toasts, modals) must stack and space themselves correctly. Phone checks run at 375 px; the
 * desktop project proves the phone-only parts stay away from wide screens.
 */

const STORAGE_KEY = "path.applications.v1";
const KEY = "AIzaTESTKEY-1234567890-zzzz";
const GUIDE = "/industrias/banca-de-inversion/como-funciona";

const bar = (page: Page) => page.getByRole("navigation", { name: "Barra inferior" });
const toastRegion = (page: Page) => page.getByRole("region", { name: "Avisos" });
const box = async (loc: Locator) => (await loc.boundingBox())!;

/**
 * True when `loc` cannot be reached under an open modal: the topmost thing at its centre is inside
 * the <dialog>, or it has left the screen (the bottom bar hides while a field has the focus).
 */
const coveredByModal = (loc: Locator) =>
  loc.evaluate((el) => {
    const r = el.getBoundingClientRect();
    if (r.top >= window.innerHeight) return !!document.querySelector("dialog[open]");
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return !!top?.closest("dialog[open]");
  });

async function seedApplication(page: Page) {
  await page.addInitScript(
    ([key]) => {
      localStorage.setItem(
        key!,
        JSON.stringify({
          version: 1,
          items: [
            {
              id: "a1",
              firm: "Empresa de ejemplo",
              industry: "consulting",
              role: "Analista",
              stage: "enviada",
              applied_on: null,
              next_step: null,
              next_step_on: null,
              url: null,
              notes: null,
            },
          ],
        }),
      );
    },
    [STORAGE_KEY],
  );
}

test("the theme colour is declared, and the viewport covers the notch", async ({ page }) => {
  await page.goto("/");
  const colours = await page.$$eval('meta[name="theme-color"]', (els) =>
    els.map((e) => [e.getAttribute("media"), e.getAttribute("content")]),
  );
  expect(colours).toEqual(expect.arrayContaining([[null, "#eceee8"]]));
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    "content",
    /viewport-fit=cover/,
  );
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute(
    "content",
    "Path",
  );
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute(
    "content",
    "default",
  );
});

test.describe("phone", () => {
  test.beforeEach(({ isMobile }) => test.skip(!isMobile, "phone only"));

  test("palette and a sheet stack above the bottom bar", async ({ page }) => {
    await page.goto("/industrias");
    await expect(bar(page)).toBeVisible();

    await bar(page).getByRole("button", { name: "Buscar" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    // Poll: the sheet animates in, so under load the first hit-test can still reach the bar.
    await expect.poll(() => coveredByModal(bar(page))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();

    await bar(page).getByRole("button", { name: "Oportunidades" }).click();
    await expect(page.getByRole("dialog", { name: "Oportunidades" })).toBeVisible();
    // Poll: the sheet animates in, so under load the first hit-test can still reach the bar.
    await expect.poll(() => coveredByModal(bar(page))).toBe(true);
  });

  test("the sources drawer is the shared sheet and covers the bar", async ({ page }) => {
    await page.goto(GUIDE);
    await page.getByRole("button", { name: /Ver las \d+ fuentes|Ver la fuente/ }).click();
    const drawer = page.getByRole("dialog", { name: /^Fuentes/ });
    await expect(drawer).toBeVisible();
    await expect(drawer).toHaveAttribute("data-placement", "side");
    // The bar may be scrolled away here; the sheet is pinned to the bottom edge and tall enough
    // to cover the bar's resting place (56 px + safe area) either way.
    const d = await box(drawer);
    expect(d.y + d.height).toBeGreaterThanOrEqual(811);
    expect(d.y).toBeLessThanOrEqual(812 - 57);
    await expect(drawer.getByRole("link").first()).toBeVisible();
  });

  test("a toast sits above the bottom bar", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
    await page.goto(GUIDE);
    await expect(bar(page)).toBeVisible();
    await page.getByRole("button", { name: "Copiar enlace" }).click();
    const toast = toastRegion(page).locator("> div").first();
    await expect(toast).toBeVisible();
    const t = await box(toast);
    const b = await box(bar(page));
    expect(t.y + t.height).toBeLessThanOrEqual(b.y + 0.5);
    expect(t.x).toBeGreaterThanOrEqual(0);
    expect(t.x + t.width).toBeLessThanOrEqual(375);
  });

  test("/candidaturas: the add action sticks above the bar and is not covered", async ({
    page,
  }) => {
    await seedApplication(page);
    await page.goto("/candidaturas");
    const group = page.getByRole("group", { name: "Candidaturas" });
    await expect(group).toBeVisible();
    const add = group.getByRole("button", { name: "Añadir candidatura" });
    await expect(add).toBeEnabled();

    // Exactly one visible "add" button on a phone: the toolbar one gives way.
    await expect(
      page.getByRole("button", { name: "Añadir candidatura" }).filter({ visible: true }),
    ).toHaveCount(1);

    const g = await box(group);
    const b = await box(bar(page));
    expect(g.y + g.height).toBeLessThanOrEqual(b.y + 1);

    // The topmost element at the button centre is the button itself.
    const hit = await add.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el;
    });
    expect(hit).toBe(true);

    // The toast region (empty here) sits above the sticky action, not behind it.
    const region = await box(toastRegion(page));
    expect(region.y + region.height).toBeLessThanOrEqual(g.y + 1);

    await add.click();
    await expect(page.getByLabel(/Empresa|Firma/).first()).toBeFocused();
    // A field has focus: toasts move to the top edge so they never cover it.
    await expect(toastRegion(page)).toHaveAttribute("data-typing", "true");
    expect((await box(toastRegion(page))).y).toBeLessThan(120);
  });

  test("/practica: Enviar sticks above the bar once a session runs", async ({ page }) => {
    await page.route("https://generativelanguage.googleapis.com/**", async (route) => {
      const cors = {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
        "access-control-allow-methods": "POST, OPTIONS",
      };
      if (route.request().method() === "OPTIONS") {
        await route.fulfill({ status: 204, headers: cors });
        return;
      }
      const data = JSON.stringify({
        candidates: [{ content: { parts: [{ text: "Hola, empezamos." }] } }],
      });
      await route.fulfill({
        status: 200,
        headers: { ...cors, "content-type": "text/event-stream" },
        body: `data: ${data}\n\n`,
      });
    });
    await page.goto("/practica");
    // Nothing to send before a session starts: no sticky bar.
    await expect(page.getByRole("group", { name: "Práctica" })).toHaveCount(0);

    await page.getByLabel("Clave de Google Gemini").fill(KEY);
    await page.getByRole("button", { name: "Guardar clave" }).click();
    await page.getByRole("button", { name: "Empezar la práctica" }).click();
    const log = page.getByRole("log", { name: "Conversación" });
    await expect(log).toContainText("Hola, empezamos.");

    const group = page.getByRole("group", { name: "Práctica" });
    await expect(group).toBeVisible();
    const send = group.getByRole("button", { name: "Enviar" });
    await expect(send).toBeDisabled();
    await page.getByLabel("Tu respuesta").fill("Mi primera respuesta.");
    await expect(send).toBeEnabled();

    // With the field focused the bar is hidden and the sticky action rides down, still in view.
    const g = await box(group);
    expect(g.y).toBeGreaterThan(0);
    expect(g.y + g.height).toBeLessThanOrEqual(813);
    await send.click();
    await expect(log).toContainText("Mi primera respuesta.");
  });
});

test.describe("desktop", () => {
  test.beforeEach(({ isMobile }) => test.skip(isMobile, "desktop only"));

  test("no sticky action and no bottom bar on wide screens", async ({ page }) => {
    await seedApplication(page);
    await page.goto("/candidaturas");
    await expect(page.getByRole("button", { name: "Añadir candidatura" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Candidaturas" })).toHaveCount(0);
    await expect(bar(page)).toBeHidden();
  });

  test("the sources drawer is a side panel above the header", async ({ page }) => {
    await page.goto(GUIDE);
    await page.getByRole("button", { name: /Ver las \d+ fuentes|Ver la fuente/ }).click();
    const drawer = page.getByRole("dialog", { name: /^Fuentes/ });
    await expect(drawer).toBeVisible();
    expect(await coveredByModal(page.locator("header").first())).toBe(true);
  });
});
