import { expect, test, type Page } from "@playwright/test";
import { INDUSTRIES } from "../content/catalog";
import { NAV_PILLARS, pillarItems } from "../src/components/ui/site-data";

// The header: logo, four pillar menus (Industrias, Preparación, Oportunidades, Comunidad), Buscar,
// Empezar (the primary ink button) and one account button, Entrar or Mi cuenta by session. The
// desktop bar shows them from 62rem up; the phone sheet has the same links. Menus open on click or
// keyboard only: audit F9 was "hover opens, click closes". There is no theme toggle any more
// (docs/decisions.md 010).

const noOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

const nav = (page: Page) => page.getByRole("navigation", { name: "Principal", exact: true });
const trigger = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test.describe("desktop bar", () => {
  test.beforeEach(({ isMobile }) => test.skip(isMobile, "desktop bar only"));

  test("shows the four pillars, Buscar, Empezar and Entrar, in that order, and no theme toggle", async ({
    page,
  }) => {
    await page.goto("/");
    const bar = page.getByRole("banner");
    const names = await nav(page).getByRole("button").allInnerTexts();
    expect(names.map((n) => n.trim())).toEqual([
      "Industrias",
      "Preparación",
      "Oportunidades",
      "Comunidad",
    ]);
    const search = bar.getByRole("button", { name: "Buscar" }).first();
    const start = bar.getByRole("link", { name: "Empezar", exact: true });
    const signIn = bar.getByRole("link", { name: "Entrar", exact: true });
    await expect(start).toHaveAttribute("href", "/empezar");
    await expect(signIn).toHaveAttribute("href", "/entrar");
    await expect(bar.getByRole("link", { name: "Mi cuenta", exact: true })).toBeHidden();
    await expect(bar.getByRole("link", { name: "Registrarse" })).toHaveCount(0);
    await expect(bar.getByRole("link", { name: "Iniciar sesión" })).toHaveCount(0);
    await expect(bar.getByRole("link", { name: "Herramientas" })).toHaveCount(0);
    await expect(bar.getByRole("button", { name: /Tema (oscuro|claro)/ })).toHaveCount(0);
    const [a, b, c] = await Promise.all([search, start, signIn].map((l) => l.boundingBox()));
    expect(a!.x).toBeLessThan(b!.x);
    expect(b!.x).toBeLessThan(c!.x);
    // Empezar is the ink button: dark fill, light text.
    const [fill, ink] = await start.evaluate((el) => {
      const s = getComputedStyle(el);
      return [s.backgroundColor, s.color];
    });
    expect(fill).toBe("rgb(20, 26, 23)");
    expect(ink).toBe("rgb(236, 238, 232)");
  });

  test("Entrar opens the sign-in form", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("banner").getByRole("link", { name: "Entrar", exact: true }).click();
    await expect(page).toHaveURL(/\/entrar$/);
  });

  test("with a session cookie the account button is Mi cuenta, in the header and the footer", async ({
    page,
    context,
    baseURL,
  }) => {
    // The shell is static: it reads the Supabase auth cookie in the browser, before paint.
    await context.addCookies([{ name: "sb-test-auth-token", value: "x", url: baseURL! }]);
    await page.goto("/");
    const bar = page.getByRole("banner");
    await expect(bar.getByRole("link", { name: "Mi cuenta", exact: true })).toHaveAttribute(
      "href",
      "/cuenta",
    );
    await expect(bar.getByRole("link", { name: "Entrar", exact: true })).toBeHidden();
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Mi cuenta", exact: true })).toBeVisible();
    await expect(footer.getByRole("link", { name: "Entrar", exact: true })).toBeHidden();
    // It is already right in the first paint: the attribute is set before React runs.
    expect(await page.locator("html").getAttribute("data-session")).toBe("in");
  });

  test("the sign-in helper cookie alone does not count as a session", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      { name: "sb-test-auth-token-code-verifier", value: "x", url: baseURL! },
    ]);
    await page.goto("/");
    await expect(
      page.getByRole("banner").getByRole("link", { name: "Entrar", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("banner").getByRole("link", { name: "Mi cuenta", exact: true }),
    ).toBeHidden();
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
      const box = await nav(page).boundingBox();
      const pill = await page.getByRole("button", { name: "Buscar" }).first().boundingBox();
      expect(box!.x + box!.width).toBeLessThan(pill!.x);
      expect(pill!.height).toBeLessThanOrEqual(44);
      // The last menu's panel stays inside the window.
      await trigger(page, "Comunidad").click();
      const panel = await page.locator("#panel-comunidad").boundingBox();
      expect(panel!.x + panel!.width).toBeLessThanOrEqual(width);
      expect(await noOverflow(page)).toBe(true);
    });
  }
});

test.describe("pillar menus", () => {
  test.beforeEach(({ isMobile }) => test.skip(isMobile, "desktop dropdowns"));

  test("hovering opens nothing, so the click that follows opens the menu and it stays open (F9)", async ({
    page,
  }) => {
    await page.goto("/");
    const t = trigger(page, "Preparación");
    await t.hover();
    await page.waitForTimeout(300);
    await expect(t).toHaveAttribute("aria-expanded", "false");
    await t.click();
    await expect(t).toHaveAttribute("aria-expanded", "true");
    // The pointer is still on the button; moving it off the menu does not close it either.
    await page.mouse.move(10, 400);
    await page.waitForTimeout(400);
    await expect(t).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#panel-preparacion")).toBeVisible();
  });

  test("hovering another pillar while one is open changes nothing", async ({ page }) => {
    await page.goto("/");
    await trigger(page, "Industrias").click();
    await trigger(page, "Comunidad").hover();
    await page.waitForTimeout(300);
    await expect(trigger(page, "Industrias")).toHaveAttribute("aria-expanded", "true");
    await expect(trigger(page, "Comunidad")).toHaveAttribute("aria-expanded", "false");
    await trigger(page, "Comunidad").click();
    await expect(trigger(page, "Comunidad")).toHaveAttribute("aria-expanded", "true");
    await expect(trigger(page, "Industrias")).toHaveAttribute("aria-expanded", "false");
  });

  test("a second click, Escape and a click outside close it", async ({ page }) => {
    await page.goto("/");
    const t = trigger(page, "Oportunidades");
    await t.click();
    await expect(t).toHaveAttribute("aria-expanded", "true");
    await t.click();
    await expect(t).toHaveAttribute("aria-expanded", "false");

    await t.click();
    await page.keyboard.press("Escape");
    await expect(t).toHaveAttribute("aria-expanded", "false");
    await expect(t).toBeFocused();

    await t.click();
    await expect(t).toHaveAttribute("aria-expanded", "true");
    await page.getByRole("banner").click({ position: { x: 2, y: 30 } });
    await expect(t).toHaveAttribute("aria-expanded", "false");
  });

  test("opens with Enter, Space and ArrowDown, and each item shows its one-line description", async ({
    page,
  }) => {
    await page.goto("/");
    const t = trigger(page, "Comunidad");
    await t.focus();
    await page.keyboard.press("Enter");
    await expect(t).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Space");
    await expect(t).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await page.keyboard.press("ArrowDown");
    await expect(t).toHaveAttribute("aria-expanded", "true");
    const links = nav(page).locator("#panel-comunidad").getByRole("link");
    await expect(links.first()).toBeFocused();
    const pillar = NAV_PILLARS.find((p) => p.id === "comunidad")!;
    await expect(links).toHaveCount(pillarItems(pillar).length);
    for (const l of pillarItems(pillar)) {
      const link = links.filter({ hasText: l.label }).first();
      await expect(link).toContainText(l.text);
    }
  });

  test("Industrias lists every industry, the map and Diagnóstico", async ({ page }) => {
    await page.goto("/");
    await trigger(page, "Industrias").click();
    const panel = page.locator("#panel-industrias");
    for (const i of INDUSTRIES) {
      await expect(panel.locator(`a[href="/industrias/${i.slug}"]`)).toBeVisible();
    }
    await expect(panel.getByRole("link", { name: /Mapa de las industrias/ })).toHaveAttribute(
      "href",
      "/industrias",
    );
    await expect(panel.getByRole("link", { name: /Diagnóstico/ })).toHaveAttribute(
      "href",
      "/diagnostico",
    );
    // No status badge anywhere in the menu.
    await expect(panel).not.toContainText(/Pronto|En preparación/);
  });

  test("the current section's button is marked", async ({ page }) => {
    await page.goto("/ofertas");
    await expect(trigger(page, "Oportunidades")).toHaveAttribute("data-current", "");
    await expect(trigger(page, "Comunidad")).not.toHaveAttribute("data-current", "");
  });

  // "Every route of the tree is reachable from the header in two clicks": a pillar, then a link.
  // Some targets are built by other streams of the same batch and may 404 here; the click still
  // has to land on the URL.
  const industryLinks = INDUSTRIES.map((i) => ({
    pillar: "Industrias",
    href: `/industrias/${i.slug}`,
  }));
  const links = [
    ...NAV_PILLARS.flatMap((p) => pillarItems(p).map((l) => ({ pillar: p.label, href: l.href }))),
    ...industryLinks,
  ];
  const unique = [...new Map(links.map((l) => [`${l.pillar}|${l.href}`, l])).values()];
  for (const { pillar, href } of unique) {
    test(`${pillar} -> ${href} in two clicks`, async ({ page }) => {
      await page.goto("/");
      await trigger(page, pillar).click();
      await nav(page).locator(`a[href="${href}"]`).first().click();
      await expect(page).toHaveURL((u) => u.pathname === href);
    });
  }
});

test.describe("search", () => {
  test.beforeEach(({ isMobile }) => test.skip(isMobile, "keyboard shortcut and pill"));

  test("Ctrl+K opens the palette over the whole tree, with no status badges", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Control+k");
    const box = page.getByRole("combobox", { name: /Buscar industrias/ });
    await expect(box).toBeFocused();
    await expect(box).toHaveAttribute("placeholder", /ofertas, herramientas o alertas/);
    for (const [query, name] of [
      ["kanban", "Candidaturas"],
      ["clubes", "Asociaciones y comunidades"],
      ["reto", "Reto Path"],
      ["banco", "Banco de preguntas"],
      ["eventos", "Eventos"],
      ["alertas", "Alertas"],
      ["cv", "CV y carta"],
      ["privacidad", "Privacidad"],
      ["banca proceso", "Banca de inversión: Proceso de selección"],
    ] as const) {
      await box.fill(query);
      await expect(
        page.getByRole("option", { name: new RegExp(name) }).first(),
        query,
      ).toBeVisible();
    }
    await box.fill("");
    await expect(page.getByRole("listbox")).not.toContainText(/Pronto|En preparación/);
    await page.keyboard.press("Escape");
    await expect(box).toBeHidden();
  });

  test("the Buscar button opens it too and Enter goes to the page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("banner").getByRole("button", { name: "Buscar" }).first().click();
    const box = page.getByRole("combobox", { name: /Buscar industrias/ });
    await box.fill("diagnostico");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/diagnostico$/);
  });
});

test.describe("footer", () => {
  test("has the four columns of the product map", async ({ page }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    const columns = footer.getByRole("navigation", { name: "Pie de página" });
    await expect(columns.getByRole("heading", { level: 2 })).toHaveText([
      "Explorar",
      "Preparar y aplicar",
      "Comunidad",
      "Path y legal",
    ]);
    for (const [name, href] of [
      ["Empezar", "/empezar"],
      ["Industrias", "/industrias"],
      ["CV y carta", "/preparacion/cv"],
      ["Eventos", "/eventos"],
      ["Alertas", "/alertas"],
      ["Comunidad", "/comunidad"],
      ["Asociaciones", "/comunidad/asociaciones"],
      ["Reto Path", "/comunidad/reto-path"],
      ["Contribuir", "/contribuir"],
      ["Entrar", "/entrar"],
      ["Consejo editorial", "/consejo-editorial"],
      ["Empresas", "/empresas"],
      ["Para empresas", "/para-empresas"],
      ["Términos de uso", "/legal/terminos"],
      ["Accesibilidad", "/legal/accesibilidad"],
      ["Patrocinio", "/legal/patrocinio"],
    ] as const) {
      await expect(columns.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
    }
    await expect(footer.locator('a[href*="github.com"]')).toHaveCount(0);
    await expect(footer).not.toContainText(/Mi semana|Herramientas/);
  });
});

test.describe("phone sheet", () => {
  test.beforeEach(({ isMobile }) => test.skip(!isMobile, "phone only"));

  test("holds the pillars, Empezar and Entrar, and the bar does not overflow at 375 px", async ({
    page,
  }) => {
    await page.goto("/");
    expect(await noOverflow(page)).toBe(true);
    await page.getByRole("button", { name: "Menú" }).click();
    const sheet = page.locator("#menu-movil");
    await expect(sheet.getByRole("link", { name: "Empezar", exact: true })).toHaveAttribute(
      "href",
      "/empezar",
    );
    await expect(sheet.getByRole("link", { name: "Entrar", exact: true })).toHaveAttribute(
      "href",
      "/entrar",
    );
    await expect(sheet.getByRole("link", { name: "Mi cuenta", exact: true })).toBeHidden();
    for (const p of NAV_PILLARS) {
      await expect(sheet.getByRole("heading", { name: p.label })).toBeVisible();
    }
    await expect(sheet.getByRole("button", { name: /Tema (oscuro|claro)/ })).toHaveCount(0);
  });

  test("keeps Cerrar menú pinned and clickable when scrolled at 375 px", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Menú" }).click();
    const sheet = page.locator("#menu-movil");
    await expect(sheet).toBeVisible();

    const closeBtn = sheet.getByRole("button", { name: "Cerrar menú" });
    await expect(closeBtn).toBeVisible();

    const { scrollTop, hasHorizontalOverflow } = await sheet.evaluate((dialog) => {
      const panel = dialog.firstElementChild as HTMLElement;
      panel.scrollTop = panel.scrollHeight;
      return {
        scrollTop: panel.scrollTop,
        hasHorizontalOverflow: panel.scrollWidth > panel.clientWidth,
      };
    });
    expect(scrollTop).toBeGreaterThan(0);
    expect(hasHorizontalOverflow).toBe(false);

    await expect(closeBtn).toBeVisible();
    const box = await closeBtn.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height).toBeLessThanOrEqual(72);

    await closeBtn.click();
    await expect(sheet).toBeHidden();
  });
});
