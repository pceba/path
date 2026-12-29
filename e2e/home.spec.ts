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

test("home links every industry and has no year-of-degree entry", async ({ page }) => {
  await page.goto("/");
  const main = page.getByRole("main");
  for (const i of INDUSTRIES) {
    await expect(main.locator(`a[href="/industrias/${i.slug}"]`).first()).toBeVisible();
  }
  await expect(page.getByText("¿En qué curso estás?")).toHaveCount(0);
});

test("industry map lists every industry", async ({ page }) => {
  await page.goto("/industrias");
  const main = page.getByRole("main");
  for (const i of INDUSTRIES) {
    await expect(main.locator(`a[href="/industrias/${i.slug}"]`)).toBeVisible();
  }
});

// What the hubs show (chapters, labels) belongs to the hub template and its own specs.
test("every industry has a hub, whatever its state", async ({ page }) => {
  for (const i of INDUSTRIES) {
    await page.goto(`/industrias/${i.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: i.title })).toBeVisible();
  }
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

// `/dev/*` is not served in production (notFound), so these run against `next dev` (playwright.config.ts).
const DEV_URL = process.env.DEV_URL ?? "http://localhost:3100";

test.describe("tabs", () => {
  test.skip(
    process.env.E2E_SMOKE === "1" || (!!process.env.BASE_URL && !process.env.DEV_URL),
    "dev-only route",
  );
  test.use({ baseURL: DEV_URL });

  test("work with the keyboard", async ({ page }) => {
    await page.goto("/dev/ui");
    const first = page.getByRole("tab", { name: "Primero" });
    await first.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Segundo" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.getByText("Contenido del segundo panel.")).toBeVisible();
  });
});

test("header reaches the four pillars' main pages", async ({ page, isMobile }) => {
  // Each destination lives in a header menu: a dropdown on desktop, the sheet on phones.
  const targets = [
    ["Industrias", "Mapa de las industrias", /\/industrias$/],
    ["Preparación", "Portada de Preparación", /\/preparacion$/],
    ["Preparación", "Recursos", /\/recursos$/],
    ["Oportunidades", "Ofertas", /\/ofertas$/],
    ["Comunidad", "Contribuir", /\/contribuir$/],
  ] as const;

  for (const [menu, label, url] of targets) {
    await page.goto("/");
    if (isMobile) {
      await page.getByRole("button", { name: "Menú" }).click();
      const nav = page.getByRole("navigation", { name: "Principal (móvil)" });
      await expect(nav).toBeVisible();
      await nav.getByRole("link", { name: new RegExp(`^${label}`) }).click();
    } else {
      await page.getByRole("button", { name: menu, exact: true }).click();
      await page
        .getByRole("navigation", { name: "Principal", exact: true })
        .getByRole("link", { name: new RegExp(`^${label}`) })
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
