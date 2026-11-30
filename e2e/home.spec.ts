import { expect, test, type Page } from "@playwright/test";
import { INDUSTRIES } from "../content/catalog";

const noOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test("home renders in Spanish with landmarks and a single h1", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByRole("main")).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
});

test("home links the six industries and has no year-of-degree entry", async ({ page }) => {
  await page.goto("/");
  const main = page.getByRole("main");
  for (const i of INDUSTRIES) {
    await expect(main.locator(`a[href="/industrias/${i.slug}"]`).first()).toBeVisible();
  }
  await expect(page.getByText("¿En qué curso estás?")).toHaveCount(0);
});

test("industry map lists the six industries and marks the ones in preparation", async ({
  page,
}) => {
  await page.goto("/industrias");
  const main = page.getByRole("main");
  for (const i of INDUSTRIES) {
    await expect(main.locator(`a[href="/industrias/${i.slug}"]`)).toBeVisible();
  }
  await expect(main.getByText("En preparación", { exact: true })).toHaveCount(
    INDUSTRIES.filter((i) => i.status === "preparing").length,
  );
});

test("an industry in preparation has a hub and no sections", async ({ page }) => {
  await page.goto("/industrias/private-equity");
  await expect(page.getByRole("heading", { level: 1, name: "Private equity" })).toBeVisible();
  await expect(page.getByText("En preparación").first()).toBeVisible();
  const missing = await page.goto("/industrias/private-equity/proceso");
  expect(missing?.status()).toBe(404);
});

test("no horizontal scroll on the main pages", async ({ page }) => {
  for (const path of [
    "/",
    "/industrias",
    "/industrias/consultoria",
    "/industrias/consultoria/proceso",
    "/preparacion",
    "/preparacion/entrevistas-de-caso",
    "/recursos",
    "/dev/ui",
    "/ofertas",
    "/entrar",
  ]) {
    await page.goto(path);
    expect(await noOverflow(page), path).toBe(true);
  }
});

test("skip link is the first tab stop and moves focus to main", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Saltar al contenido" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#contenido$/);
});

test("tabs work with the keyboard", async ({ page }) => {
  await page.goto("/dev/ui");
  const first = page.getByRole("tab", { name: "Primero" });
  await first.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Segundo" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("Contenido del segundo panel.")).toBeVisible();
});

test("header reaches Industrias, Preparación, Recursos and Ofertas", async ({ page, isMobile }) => {
  // Each destination lives in a header menu: a dropdown on desktop, the sheet on phones.
  const targets = [
    ["Industrias", "Ver todas las industrias", /\/industrias$/],
    ["Recursos", "Todas las guías de preparación", /\/preparacion$/],
    ["Recursos", "Biblioteca de recursos", /\/recursos$/],
    ["Herramientas", "Ofertas", /\/ofertas$/],
  ] as const;

  for (const [menu, label, url] of targets) {
    await page.goto("/");
    if (isMobile) {
      await page.getByRole("button", { name: "Menú" }).click();
      const nav = page.getByRole("navigation", { name: "Principal (móvil)" });
      await expect(nav).toBeVisible();
      await nav.getByRole("link", { name: label }).click();
    } else {
      await page.getByRole("button", { name: menu, exact: true }).click();
      await page
        .getByRole("navigation", { name: "Principal", exact: true })
        .getByRole("link", { name: label })
        .click();
    }
    await expect(page).toHaveURL(url);
  }
});

test("the mobile menu closes with Escape", async ({ page, isMobile }) => {
  test.skip(!isMobile, "phone-only menu");
  await page.goto("/");
  await page.getByRole("button", { name: "Menú" }).click();
  const menu = page.getByRole("navigation", { name: "Principal (móvil)" });
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

test("the site is light only: no theme toggle, and a dark OS preference changes nothing", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.getByRole("button", { name: /Tema (oscuro|claro)/ })).toHaveCount(0);
  const look = await page.evaluate(() => ({
    scheme: getComputedStyle(document.documentElement).colorScheme,
    bg: getComputedStyle(document.body).backgroundColor,
    theme: document.documentElement.dataset.theme ?? null,
  }));
  expect(look.scheme).toBe("light");
  expect(look.bg).toBe("rgb(236, 238, 232)");
  expect(look.theme).toBeNull();
});
