import { expect, test, type Page } from "@playwright/test";

// The header carries three account buttons: Registrarse and Iniciar sesión (quiet) and Empezar
// (the primary ink button). The desktop bar shows them from 62rem up; the phone sheet always has all
// three. There is no theme toggle any more (docs/decisions.md 010).

const noOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test.describe("desktop bar", () => {
  test.beforeEach(({ isMobile }) => test.skip(isMobile, "desktop bar only"));

  test("shows Registrarse, Iniciar sesión and Empezar, in that order, and no theme toggle", async ({
    page,
  }) => {
    await page.goto("/");
    const bar = page.getByRole("banner");
    const signUp = bar.getByRole("link", { name: "Registrarse", exact: true });
    const signIn = bar.getByRole("link", { name: "Iniciar sesión", exact: true });
    const start = bar.getByRole("link", { name: "Empezar", exact: true });
    await expect(signUp).toHaveAttribute("href", "/entrar?modo=crear");
    await expect(signIn).toHaveAttribute("href", "/entrar");
    await expect(start).toHaveAttribute("href", "/encaje");
    const [a, b, c] = await Promise.all([signUp, signIn, start].map((l) => l.boundingBox()));
    expect(a!.x).toBeLessThan(b!.x);
    expect(b!.x).toBeLessThan(c!.x);
    await expect(bar.getByRole("link", { name: /Probar Encaje/ })).toHaveCount(0);
    await expect(bar.getByRole("button", { name: /Tema (oscuro|claro)/ })).toHaveCount(0);
    // Empezar is the ink button: dark fill, light text.
    const [fill, ink] = await start.evaluate((el) => {
      const s = getComputedStyle(el);
      return [s.backgroundColor, s.color];
    });
    expect(fill).toBe("rgb(20, 26, 23)");
    expect(ink).toBe("rgb(236, 238, 232)");
  });

  test("Registrarse opens the sign-up form", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("banner").getByRole("link", { name: "Registrarse", exact: true }).click();
    await expect(page).toHaveURL(/\/entrar\?modo=crear$/);
    await expect(page.getByRole("heading", { level: 1, name: "Crear cuenta" })).toBeVisible();
  });

  for (const width of [992, 1024, 1150, 1280]) {
    test(`the bar fits at ${width} px without overflow`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      await expect(page.getByRole("banner").getByRole("link", { name: "Empezar" })).toBeVisible();
      expect(await noOverflow(page)).toBe(true);
      // Nothing in the bar wraps to a second line: it keeps its single-row height.
      const height = await page
        .locator("header > div")
        .first()
        .evaluate((el) => el.clientHeight);
      expect(height).toBeLessThanOrEqual(64);
      // The nav and the buttons do not touch, and the search pill keeps one line.
      const nav = await page
        .getByRole("navigation", { name: "Principal", exact: true })
        .boundingBox();
      const pill = await page.getByRole("button", { name: "Buscar" }).first().boundingBox();
      expect(nav!.x + nav!.width).toBeLessThan(pill!.x);
      expect(pill!.height).toBeLessThanOrEqual(44);
    });
  }
});

test.describe("phone sheet", () => {
  test.beforeEach(({ isMobile }) => test.skip(!isMobile, "phone only"));

  test("holds all three buttons, and the bar does not overflow at 375 px", async ({ page }) => {
    await page.goto("/");
    expect(await noOverflow(page)).toBe(true);
    await page.getByRole("button", { name: "Menú" }).click();
    const sheet = page.locator("#menu-movil");
    await expect(sheet.getByRole("link", { name: "Empezar", exact: true })).toHaveAttribute(
      "href",
      "/encaje",
    );
    await expect(sheet.getByRole("link", { name: "Registrarse", exact: true })).toHaveAttribute(
      "href",
      "/entrar?modo=crear",
    );
    await expect(sheet.getByRole("link", { name: "Iniciar sesión", exact: true })).toHaveAttribute(
      "href",
      "/entrar",
    );
    await expect(sheet.getByRole("button", { name: /Tema (oscuro|claro)/ })).toHaveCount(0);
  });
});
