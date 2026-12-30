import { expect, test, type Page } from "@playwright/test";

/**
 * U6 mobile-first pass: phone bottom bar, Dialog and Sheet as bottom sheets, the FilterBar sheet,
 * the PWA manifest and the 44 px target floor. Runs in both projects: the desktop project proves
 * the phone-only parts stay away from wide screens.
 */

const PHONE = { width: 375, height: 812 };
const bar = (page: Page) => page.getByRole("navigation", { name: "Barra inferior" });
const barState = (page: Page) =>
  page.evaluate(() =>
    document.querySelector("nav[aria-label='Barra inferior']")?.getAttribute("data-hidden"),
  );

test.describe("bottom bar", () => {
  test("phone: four pillars and Buscar, current section marked, no sideways scroll", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "phone only");
    await page.goto("/industrias");
    await expect(bar(page)).toBeVisible();
    await expect(bar(page).getByRole("link")).toHaveCount(0);
    const names = await bar(page).getByRole("button").allInnerTexts();
    expect(names.map((n) => n.trim())).toEqual([
      "Industrias",
      "Preparación",
      "Oportunidades",
      "Comunidad",
      "Buscar",
    ]);
    await expect(bar(page).getByRole("button", { name: "Industrias" })).toHaveAttribute(
      "data-current",
      "true",
    );
    const fits = await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
    );
    expect(fits).toBe(true);
  });

  test("desktop: not rendered", async ({ page, isMobile }) => {
    test.skip(isMobile, "desktop only");
    await page.goto("/");
    await expect(bar(page)).toBeHidden();
  });

  test("a pillar opens a sheet with its links and returns focus", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone only");
    await page.goto("/");
    const opener = bar(page).getByRole("button", { name: "Oportunidades" });
    await opener.click();
    const sheet = page.getByRole("dialog", { name: "Oportunidades" });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole("link")).toHaveCount(7);
    // Pinned to the bottom edge at phone width.
    // The slide-in takes a moment: wait until the sheet rests on the bottom edge.
    await expect
      .poll(async () => {
        const b = await sheet.boundingBox();
        return b ? Math.round(b.y + b.height) : -1;
      })
      .toBe(PHONE.height);
    expect((await sheet.boundingBox())?.x).toBe(0);
    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(opener).toBeFocused();
    await opener.click();
    await sheet.getByRole("link", { name: /Calendario/ }).click();
    await expect(page).toHaveURL(/\/calendario$/);
    await expect(sheet).toBeHidden();
  });

  test("Buscar opens the command palette", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone only");
    await page.goto("/");
    await bar(page).getByRole("button", { name: "Buscar" }).click();
    await expect(page.getByRole("combobox", { name: /Buscar industrias/ })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("combobox")).toBeHidden();
  });

  test("hides while scrolling down, returns on scroll up, never over a focused field", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "phone only");
    await page.goto("/");
    expect(await barState(page)).toBe("false");
    await page.evaluate(() => window.scrollTo(0, 1600));
    await expect.poll(() => barState(page)).toBe("true");
    expect(await page.evaluate(() => document.documentElement.dataset.bottomBar)).toBe("hidden");
    await page.evaluate(() => window.scrollTo(0, 1200));
    await expect.poll(() => barState(page)).toBe("false");
    expect(await page.evaluate(() => document.documentElement.dataset.bottomBar)).toBe("shown");

    await page.goto("/entrar");
    const field = page.getByRole("textbox").first();
    await field.focus();
    await expect.poll(() => barState(page)).toBe("true");
    await field.blur();
    await expect.poll(() => barState(page)).toBe("false");
  });

  test("a keyboard user tabbing to the bar brings it back", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone only");
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 2000));
    await expect.poll(() => barState(page)).toBe("true");
    await bar(page).getByRole("button", { name: "Industrias" }).focus();
    await expect.poll(() => barState(page)).toBe("false");
  });

  test("the footer is never covered by the bar", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone only");
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.evaluate(() => window.scrollBy(0, -10));
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const covered = await page.evaluate(() => {
      const last = [...document.querySelectorAll("footer a")].at(-1) as HTMLElement;
      const nav = document.querySelector("nav[aria-label='Barra inferior']") as HTMLElement;
      const hidden = nav.getAttribute("data-hidden") === "true";
      return !hidden && last.getBoundingClientRect().bottom > nav.getBoundingClientRect().top;
    });
    expect(covered).toBe(false);
  });

  const seedApplications = (page: Page, count = 4) =>
    page.addInitScript((n: number) => {
      const items = Array.from({ length: n }, (_, i) => ({
        id: `a${i + 1}`,
        firm: `Empresa ${i + 1}`,
        stage: "enviada",
      }));
      localStorage.setItem("path.applications.v1", JSON.stringify({ version: 1, items }));
    }, count);

  test("320 px and 200% text resize: labels wrap without clipping and StickyActions never overlaps", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "phone only");
    await seedApplications(page, 2);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto("/candidaturas");
    await expect(bar(page)).toBeVisible();
    const sticky = page.locator("[data-sticky-actions]");
    await expect(sticky).toBeVisible();

    const measure = () =>
      page.evaluate(() => {
        const nav = document.querySelector("nav[aria-label='Barra inferior']") as HTMLElement;
        const stickyEl = document.querySelector("[data-sticky-actions]") as HTMLElement;
        const buttons = [...nav.querySelectorAll("button")];
        const labels = [...nav.querySelectorAll("button > span:last-child")] as HTMLElement[];
        const navRect = nav.getBoundingClientRect();
        const stickyRect = stickyEl.getBoundingClientRect();
        const actualH = getComputedStyle(document.documentElement)
          .getPropertyValue("--bottom-bar-actual-h")
          .trim();
        return {
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          navHeight: nav.offsetHeight,
          actualH,
          navTop: navRect.top,
          stickyBottom: stickyRect.bottom,
          minButtonHeight: Math.min(...buttons.map((b) => b.getBoundingClientRect().height)),
          clippedLabels: labels
            .filter((el) => el.scrollWidth > el.clientWidth + 1)
            .map((el) => el.textContent?.trim()),
        };
      });

    await expect.poll(async () => (await measure()).actualH).toMatch(/^\d+px$/);
    const at320 = await measure();
    expect(at320.clippedLabels).toEqual([]);
    expect(at320.pageOverflow).toBeLessThanOrEqual(1);
    expect(at320.minButtonHeight).toBeGreaterThanOrEqual(43.5);
    expect(at320.actualH).toBe(`${at320.navHeight}px`);
    expect(at320.stickyBottom).toBeLessThanOrEqual(at320.navTop + 1);

    // Simulate 200% text resize (WCAG 2.2 SC 1.4.4).
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    await expect
      .poll(async () => {
        const m = await measure();
        return m.actualH === `${m.navHeight}px` && m.navHeight > at320.navHeight;
      })
      .toBe(true);

    const at200 = await measure();
    expect(at200.clippedLabels).toEqual([]);
    expect(at200.minButtonHeight).toBeGreaterThanOrEqual(43.5);
    expect(at200.stickyBottom).toBeLessThanOrEqual(at200.navTop + 1);
  });

  test("phone: root scroll-padding-block-end reserves BottomBar and StickyActions height", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "phone only");
    await seedApplications(page, 6);
    await page.goto("/candidaturas");
    const sticky = page.locator("[data-sticky-actions]");
    await expect(sticky).toBeVisible();

    await expect
      .poll(() =>
        page.evaluate(() =>
          parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sticky-h")),
        ),
      )
      .toBeGreaterThan(0);

    const metrics = await page.evaluate(() => {
      const root = document.documentElement;
      const cs = getComputedStyle(root);
      const nav = document.querySelector("nav[aria-label='Barra inferior']") as HTMLElement;
      const stickyEl = document.querySelector("[data-sticky-actions]") as HTMLElement;
      return {
        scrollPadEnd: parseFloat(cs.scrollPaddingBlockEnd),
        navHeight: nav.offsetHeight,
        stickyHeight: stickyEl.offsetHeight,
      };
    });
    expect(metrics.scrollPadEnd).toBeGreaterThanOrEqual(
      metrics.navHeight + metrics.stickyHeight + 15,
    );

    // Focus the last application's edit button and confirm it scrolls clear of StickyActions.
    const lastEdit = page.getByRole("button", { name: "Editar Empresa 6" });
    await lastEdit.focus();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const active = document.activeElement as HTMLElement;
          const stickyEl = document.querySelector("[data-sticky-actions]") as HTMLElement;
          return active.getBoundingClientRect().bottom <= stickyEl.getBoundingClientRect().top + 1;
        }),
      )
      .toBe(true);

    // Even when BottomBar hides, scroll-padding-block-end still reserves --sticky-h + --space-4.
    const hiddenPadEnd = await page.evaluate(() => {
      const root = document.documentElement;
      root.dataset.bottomBar = "hidden";
      return parseFloat(getComputedStyle(root).scrollPaddingBlockEnd);
    });
    expect(hiddenPadEnd).toBeGreaterThanOrEqual(metrics.stickyHeight + 15);
  });

  test("desktop: phoneOnly StickyActions sets --sticky-h to 0px and root scroll-padding reacts to --sticky-h", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "desktop only");
    await seedApplications(page, 2);
    await page.goto("/candidaturas");
    await expect(page.getByTestId("application")).toHaveCount(2);
    await expect(page.locator("[data-sticky-actions]")).toBeHidden();

    await expect
      .poll(() =>
        page.evaluate(() =>
          getComputedStyle(document.documentElement).getPropertyValue("--sticky-h").trim(),
        ),
      )
      .toBe("0px");

    const initial = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      return {
        stickyH: cs.getPropertyValue("--sticky-h").trim(),
        scrollPadEnd: parseFloat(cs.scrollPaddingBlockEnd),
      };
    });
    expect(initial.stickyH).toBe("0px");
    expect(initial.scrollPadEnd).toBeCloseTo(16, 0);

    // When a non-phoneOnly StickyActions bar is active on desktop, scroll-padding-block-end grows.
    const withSticky = await page.evaluate(() => {
      const root = document.documentElement;
      root.style.setProperty("--sticky-h", "72px");
      return parseFloat(getComputedStyle(root).scrollPaddingBlockEnd);
    });
    expect(withSticky).toBeCloseTo(88, 0);
  });
});

// `/dev/*` is not served in production (notFound), so these run against `next dev` (playwright.config.ts).
const DEV_URL = process.env.DEV_URL ?? "http://localhost:3100";

test.describe("dialog and sheet", () => {
  test.skip(!!process.env.BASE_URL && !process.env.DEV_URL, "dev-only route");
  test.use({ baseURL: DEV_URL });

  test("Dialog is a bottom sheet under 600 px and a centred modal above", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/dev/ui");
    await page.getByRole("button", { name: "Abrir hoja" }).click();
    const dialog = page.getByRole("dialog", { name: "Filtros de ejemplo" });
    await expect(dialog).toBeVisible();
    // Let the slide-in finish before measuring.
    await expect
      .poll(async () => {
        const b = await dialog.boundingBox();
        return b ? Math.round(b.y + b.height) : -1;
      })
      .toBe(812);
    const phone = await dialog.boundingBox();
    expect(phone?.width).toBe(375);
    await expect(dialog.getByRole("button", { name: "Cerrar" })).toBeVisible();
    await page.keyboard.press("Escape");

    await page.setViewportSize({ width: 900, height: 700 });
    await page.getByRole("button", { name: "Abrir hoja" }).click();
    await expect(dialog).toBeVisible();
    const wide = await dialog.boundingBox();
    expect(wide?.width).toBeLessThan(600);
    expect((wide?.y ?? 0) + (wide?.height ?? 0)).toBeLessThan(700);
  });

  test("sheet motion is off under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize(PHONE);
    await page.goto("/dev/ui");
    await page.getByRole("button", { name: "Abrir hoja" }).click();
    const dialog = page.getByRole("dialog", { name: "Filtros de ejemplo" });
    await expect(dialog).toBeVisible();
    const t = await dialog.evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(t.split(",").every((d) => parseFloat(d) < 0.001)).toBe(true);
  });
});

test.describe("filter sheet", () => {
  test("/recursos at 375 px: «Filtros» opens a bottom sheet with the chips", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "phone only");
    await page.goto("/recursos");
    const toggle = page.getByRole("button", { name: /^Filtros/ });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("dialog", { name: "Filtros" })).toBeHidden();
    await toggle.click();
    const sheet = page.getByRole("dialog", { name: "Filtros" });
    await expect(sheet).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect
      .poll(async () => {
        const b = await sheet.boundingBox();
        return b ? Math.round(b.y + b.height) : -1;
      })
      .toBe(PHONE.height);
    const chips = sheet.getByRole("link").or(sheet.getByRole("button", { pressed: false }));
    expect(await chips.count()).toBeGreaterThan(2);
    await sheet.getByRole("button", { name: "Ver resultados" }).click();
    await expect(sheet).toBeHidden();
    await expect(toggle).toBeFocused();
  });
});

test.describe("PWA manifest", () => {
  test("is standalone with maskable icon and shortcuts, and no service worker", async ({
    page,
    request,
  }) => {
    const m = await (await request.get("/manifest.webmanifest")).json();
    expect(m.display).toBe("standalone");
    expect(m.start_url).toBe("/");
    expect(m.theme_color).toMatch(/^#[0-9a-f]{6}$/i);
    expect(m.background_color).toMatch(/^#[0-9a-f]{6}$/i);
    const maskable = m.icons.find((i: { purpose: string }) => i.purpose === "maskable");
    expect(maskable).toBeTruthy();
    expect((await request.get(maskable.src)).status()).toBe(200);
    expect(m.shortcuts.length).toBeGreaterThan(0);
    await page.goto("/");
    const workers = await page.evaluate(
      async () => (await navigator.serviceWorker.getRegistrations()).length,
    );
    expect(workers).toBe(0);
  });
});

/**
 * 44 × 44 px floor (WCAG 2.5.5 target, our own bar) at 375 px on the key routes: every visible
 * button, form control and non-inline link. Inline links inside running text are exempt, as in
 * WCAG 2.5.8. Radios and checkboxes are measured by their label, the row people actually tap.
 */
/**
 * Secondary text links that live in folders other streams own (home sections U5, industry cards,
 * calendar rows U7). Listed in docs/handover/u6-mobile.md; delete an entry when its owner fixes it.
 */
const OWNED_ELSEWHERE = [
  /^Ver el mapa →$/,
  /^Fuente: /,
  /^Ver la guía$/,
  /^Web oficial de /,
  /^https?:\/\//,
].map((r) => r.source);

const TARGET_ROUTES = [
  "/",
  "/industrias",
  "/industrias/consultoria",
  "/preparacion",
  "/recursos",
  "/ofertas",
  "/candidaturas",
  "/calendario",
  "/diagnostico",
  "/encaje",
  "/practica",
  "/empezar",
  "/entrar",
];

test.describe("44 px targets at 375 px", () => {
  test.skip(({ isMobile }) => !isMobile, "phone only");
  for (const route of TARGET_ROUTES) {
    test(route, async ({ page }) => {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      const small = await page.evaluate((skip) => {
        const skipRes = skip.map((s) => new RegExp(s));
        const MIN = 43.5;
        const out: string[] = [];
        const visible = (el: Element) => {
          const cs = getComputedStyle(el);
          if (cs.visibility === "hidden" || cs.display === "none" || cs.opacity === "0")
            return false;
          const r = el.getBoundingClientRect();
          return r.width > 1 && r.height > 1 && !el.closest("[hidden],[inert],dialog:not([open])");
        };
        const els = document.querySelectorAll(
          "button, [role=button], summary, select, textarea, input:not([type=hidden]), a[href]",
        );
        for (const el of els) {
          if (!visible(el)) continue;
          if (el.matches("a.skip, a[href='#contenido']")) continue;
          let box: Element = el;
          if (el instanceof HTMLInputElement && ["checkbox", "radio"].includes(el.type)) {
            box = el.closest("label") ?? el;
          }
          if (el.matches("a[href]")) {
            // Inline links in running text are exempt.
            if (getComputedStyle(el).display === "inline") continue;
          }
          if (!visible(box)) continue;
          const r = box.getBoundingClientRect();
          if (r.width < MIN || r.height < MIN) {
            const name = (el.getAttribute("aria-label") || el.textContent || "")
              .trim()
              .slice(0, 30);
            if (skipRes.some((re) => re.test(name))) continue;
            out.push(
              `${el.tagName.toLowerCase()} «${name}» ${Math.round(r.width)}×${Math.round(r.height)}`,
            );
          }
        }
        return out;
      }, OWNED_ELSEWHERE);
      expect(small, `targets under 44 px on ${route}`).toEqual([]);
    });
  }
});
