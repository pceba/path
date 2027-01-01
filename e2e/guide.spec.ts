import { expect, test } from "@playwright/test";
import { INDUSTRIES } from "../content/catalog";

/** All ten chapters of every industry, outlines included. */
const PAGES = INDUSTRIES.flatMap((i) =>
  [...i.sections, ...i.segments].map((p) => `/industrias/${i.slug}/${p.slug}`),
);
/** Three `##` headings, so the table of contents and the scroll-spy have something to do. */
const LONG = "/industrias/big-law/empresas";

test("every table-of-contents link points at a heading that exists, on every guide page", async ({
  page,
}) => {
  test.setTimeout(240_000);
  for (const path of PAGES) {
    await page.goto(path);
    const missing = await page.evaluate(() =>
      [...document.querySelectorAll('nav[aria-label="En esta página"] a')]
        .map((a) => a.getAttribute("href")?.slice(1) ?? "")
        .filter((id) => !document.getElementById(id)),
    );
    expect(missing, path).toEqual([]);
    // One heading per id, so anchors never collide.
    const ids = await page.evaluate(() =>
      [...document.querySelectorAll("article h2[id]")].map((h) => h.id),
    );
    expect(new Set(ids).size, path).toBe(ids.length);
  }
});

test("hero band: decorative photo on chapters and hubs, title and meta in view", async ({
  page,
}) => {
  await page.goto(LONG);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: "Empresas en España" })).toBeVisible();
  await expect(main.getByText(/\d+ min de lectura/)).toBeVisible();
  await expect(main.getByText(/Revisada el/).first()).toBeVisible();
  await expect(main.getByText(/sección \d+ de \d+/i)).toBeVisible();
  // The chapter's photo is decorative, and the text starts within the first screen.
  const chapterPhoto = main.locator("header img");
  await expect(chapterPhoto).toHaveCount(1);
  await expect(chapterPhoto).toHaveAttribute("alt", "");
  await expect(main.locator("article h2").first()).toBeInViewport();

  // The industry hub keeps the decorative photo with an empty alt.
  await page.goto("/industrias/big-law");
  const hubMain = page.getByRole("main");
  const photo = hubMain.locator("img[alt='']").first();
  await expect(photo).toBeVisible();
  expect(await hubMain.locator("img:not([alt=''])").count()).toBe(0);
});

test("desktop: sticky table of contents follows the scroll (scroll-spy)", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "the sticky rail is for wide screens");
  await page.setViewportSize({ width: 1400, height: 800 });
  await page.goto(LONG);
  const rail = page.locator('nav[aria-label="En esta página"]').filter({ visible: true });
  await expect(rail).toHaveCount(1);
  const links = rail.getByRole("link");
  await expect(links).toHaveCount(3);

  await links.nth(2).click();
  await expect(page).toHaveURL(/#despachos-internacionales-en-madrid$/);
  await expect(links.nth(2)).toHaveAttribute("aria-current", "location");
  await expect(links.nth(0)).not.toHaveAttribute("aria-current", "location");

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(links.nth(2)).not.toHaveAttribute("aria-current", "location");
  // Still on screen while the article scrolls.
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect(rail).toBeInViewport();
});

test("phone: sticky guide bar opens the index sheet and jumps to the heading", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "phone-only");
  await page.goto(LONG);
  const trigger = page.getByRole("button", { name: /Índice/ });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Big Law" });
  await expect(dialog).toBeVisible();
  const toc = dialog.getByRole("navigation", { name: "En esta página" });
  const link = toc.getByRole("link", { name: "Despachos españoles" });
  await expect(link).toBeVisible();
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#despachos-espanoles$/);
  const targetHeading = page.locator("#despachos-espanoles");
  await expect(targetHeading).toHaveAttribute("tabindex", "-1");
  await expect(targetHeading).toBeFocused();
  await expect(targetHeading).toBeInViewport();
  // Subsequent Tab press continues forward inside the target section instead of jumping back up.
  await page.keyboard.press("Tab");
  const nextFocusInSection = await page.evaluate(() => {
    const active = document.activeElement;
    const section = document.getElementById("despachos-espanoles")?.closest("section");
    return Boolean(
      active &&
      section &&
      active !== document.getElementById("despachos-espanoles") &&
      section.contains(active),
    );
  });
  expect(nextFocusInSection).toBe(true);
  // Wait for smooth scrolling to land below the sticky header + guide bar before reopening the sheet.
  await expect
    .poll(() =>
      page.evaluate(() => {
        const heading = document.getElementById("despachos-espanoles");
        const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
        const bar =
          document.querySelector("[data-mobile-guide-bar]")?.getBoundingClientRect().height ?? 0;
        return heading ? heading.getBoundingClientRect().top - (header + bar + 24) : Infinity;
      }),
    )
    .toBeLessThanOrEqual(0);

  // Reopen via dispatchEvent so Playwright's scrollIntoViewIfNeeded on the sticky bar does not
  // scroll the page upward against html scroll-padding-top.
  await trigger.dispatchEvent("click");
  await expect(dialog).toBeVisible();
  await expect(link).toHaveAttribute("aria-current", "location");
  await expect(toc.getByRole("link").first()).not.toHaveAttribute("aria-current", "location");

  // Verify reduced-motion scrolling, hash update, and heading focus on another TOC jump.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const thirdLink = toc.getByRole("link", { name: "Despachos internacionales en Madrid" });
  await thirdLink.focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#despachos-internacionales-en-madrid$/);
  const thirdHeading = page.locator("#despachos-internacionales-en-madrid");
  await expect(thirdHeading).toBeFocused();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const heading = document.getElementById("despachos-internacionales-en-madrid");
        const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
        const bar =
          document.querySelector("[data-mobile-guide-bar]")?.getBoundingClientRect().height ?? 0;
        return heading ? heading.getBoundingClientRect().top - (header + bar + 24) : Infinity;
      }),
    )
    .toBeLessThanOrEqual(0);

  await page.evaluate(() => window.scrollTo(0, 0));
  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(link).not.toHaveAttribute("aria-current", "location");
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("reading progress bar fills from 0 to 1 over the article", async ({ page }) => {
  await page.goto(LONG);
  const bar = page.locator("[data-reading-progress]");
  const read = () => bar.evaluate((el) => Number(el.style.getPropertyValue("--read") || "0"));
  expect(await read()).toBeLessThan(0.05);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(read).toBeGreaterThan(0.9);
});

test("previous/next cards show the neighbour's summary and navigate", async ({ page }) => {
  await page.goto("/industrias/big-law/empresas");
  const pager = page.getByRole("navigation", { name: "Anterior y siguiente" });
  await expect(pager.getByRole("link", { name: /Anterior/ })).toContainText("Perfiles y grados");
  await expect(pager.getByRole("link", { name: /Siguiente/ })).toContainText(
    "Medias por nivel de un estudio salarial",
  );
  await pager.getByRole("link", { name: /Siguiente/ }).click();
  await expect(page).toHaveURL(/\/industrias\/big-law\/sueldos$/);
});

test("Copiar enlace copies the page address and shows a toast", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
  await page.goto(LONG);
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  await expect(page.getByRole("region", { name: "Avisos" })).toContainText(
    /Enlace copiado|No se pudo copiar/,
  );
});

test("the hubs share one template: hero, ten chapters, firms, tools, exercise and D1(b) status line", async ({
  page,
}) => {
  for (const [slug, name] of [
    ["banca-de-inversion", "Banca de inversión"],
    ["private-equity", "Private equity"],
    ["data-science", "Data science"],
    ["inteligencia-artificial", "Inteligencia artificial"],
    ["emprendimiento", "Emprendimiento"],
  ]) {
    await page.goto(`/industrias/${slug}`);
    await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
    await expect(page.getByRole("link", { name: /Empieza por/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Copiar enlace" })).toBeVisible();
    const main = page.getByRole("main");
    await expect(main.locator("h2:not(aside h2)")).toHaveCount(4);
    await expect(
      main.getByRole("region", { name: "La guía, en orden" }).getByRole("listitem"),
    ).toHaveCount(9);
    await expect(main.getByRole("link", { name: "Hacer ejercicio" })).toHaveAttribute(
      "href",
      `/industrias/${slug}/ejercicio`,
    );
    await expect(
      main.getByText("Guía en preparación: estos capítulos aún no tienen revisión profesional."),
    ).toBeVisible();
    await expect(main.getByText(/pronto|próximamente/i)).toHaveCount(0);
  }
});

test("no horizontal scroll on guide pages", async ({ page }) => {
  for (const path of [LONG, "/industrias/consultoria/proceso", "/industrias/banca-de-inversion"]) {
    await page.goto(path);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
      path,
    ).toBe(true);
  }
});

test("sources are a drawer: the button and an in-text citation open it, Escape closes it", async ({
  page,
}) => {
  await page.goto("/industrias/banca-de-inversion/como-funciona");
  const region = page.getByRole("region", { name: "Fuentes" });
  const drawer = page.getByRole("dialog", { name: /^Fuentes/ });
  await expect(drawer).toBeHidden();

  await region.getByRole("button", { name: /Ver las \d+ fuentes|Ver la fuente/ }).click();
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("link").first()).toHaveAttribute("href", /^https?:\/\//);
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();

  // An in-text citation opens the drawer on its entry and marks it.
  await page.locator('article a[href^="#fuente-"]:visible').first().click();
  await expect(drawer).toBeVisible();
  await expect(drawer.locator("li[data-hit]")).toHaveCount(1);
  await expect(drawer.locator("li[data-hit]")).toBeInViewport();
  await drawer.getByRole("button", { name: "Cerrar" }).click();
  await expect(drawer).toBeHidden();
});

test("citation preview tooltip is hoverable, persistent, and dismissible with Escape", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "pointer hover tooltip is for fine pointers");
  await page.goto("/industrias/banca-de-inversion/como-funciona");
  const citations = page.locator('article a[href^="#fuente-"]:visible');
  const firstCite = citations.first();
  const tooltip = page.locator('[role="tooltip"]');

  await expect(tooltip).toHaveAttribute("data-open", "false");

  // Hovering a citation opens the tooltip with pointer events enabled. The markup is static, so
  // re-enter the link until hydration has attached the delegated pointer listeners.
  await expect(async () => {
    await page.mouse.move(0, 0);
    await firstCite.hover();
    await expect(tooltip).toHaveAttribute("data-open", "true", { timeout: 1000 });
  }).toPass();
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toHaveCSS("pointer-events", "auto");

  // Moving the pointer across the 8px gap onto the tooltip card keeps it open.
  const box = (await tooltip.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(300);
  await expect(tooltip).toHaveAttribute("data-open", "true");
  await expect(tooltip).toBeVisible();

  // Pressing Escape while hovered over the tooltip dismisses it immediately.
  await page.keyboard.press("Escape");
  await expect(tooltip).toHaveAttribute("data-open", "false");
  await expect(tooltip).toHaveCSS("pointer-events", "none");

  // Leaving both the citation and the tooltip hides it after the grace delay.
  await firstCite.hover();
  await expect(tooltip).toHaveAttribute("data-open", "true");
  const reopenedBox = (await tooltip.boundingBox())!;
  await page.mouse.move(
    reopenedBox.x + reopenedBox.width / 2,
    reopenedBox.y + reopenedBox.height / 2,
  );
  await expect(tooltip).toHaveAttribute("data-open", "true");
  await page.mouse.move(0, 0);
  await expect(tooltip).toHaveAttribute("data-open", "false");

  // Focus + hover overlap: leaving the card while the anchor keeps focus keeps it open.
  await firstCite.focus();
  await expect(tooltip).toHaveAttribute("data-open", "true");
  const focusedBox = (await tooltip.boundingBox())!;
  await page.mouse.move(focusedBox.x + focusedBox.width / 2, focusedBox.y + focusedBox.height / 2);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
  await expect(tooltip).toHaveAttribute("data-open", "true");
  await page.keyboard.press("Escape");
  await expect(tooltip).toHaveAttribute("data-open", "false");
});

test("the sources drawer is a side panel on desktop and a bottom sheet on phones", async ({
  page,
  isMobile,
}) => {
  await page.goto("/industrias/banca-de-inversion/como-funciona");
  await page.getByRole("button", { name: /Ver las \d+ fuentes|Ver la fuente/ }).click();
  const drawer = page.getByRole("dialog", { name: /^Fuentes/ });
  await expect(drawer).toBeVisible();
  const box = (await drawer.boundingBox())!;
  const view = page.viewportSize()!;
  if (isMobile) {
    expect(box.width).toBeGreaterThanOrEqual(view.width - 1);
    expect(box.y + box.height).toBeGreaterThanOrEqual(view.height - 1); // pinned to the bottom
    expect(box.height).toBeLessThan(view.height);
  } else {
    expect(box.x + box.width).toBeGreaterThanOrEqual(view.width - 1); // pinned to the right
    expect(box.height).toBeGreaterThanOrEqual(view.height - 1);
    expect(box.width).toBeLessThan(view.width * 0.5);
  }
});

test("phone: MobileGuideBar publishes --top-sticky-h so reverse-tabbing never obscures focused links", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "phone-only");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/industrias/consultoria/sueldos");

  const guideBar = page.locator("[data-mobile-guide-bar]");
  await expect(guideBar).toBeVisible();

  await expect
    .poll(() =>
      page.evaluate(() =>
        parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--top-sticky-h")),
      ),
    )
    .toBeGreaterThan(0);

  const initial = await page.evaluate(() => {
    const root = document.documentElement;
    const cs = getComputedStyle(root);
    const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
    const bar = document.querySelector("[data-mobile-guide-bar]") as HTMLElement;
    return {
      topStickyH: cs.getPropertyValue("--top-sticky-h").trim(),
      barHeight: bar.offsetHeight,
      scrollPadStart: parseFloat(cs.scrollPaddingBlockStart),
      headerHeight: header,
    };
  });
  expect(initial.topStickyH).toBe(`${initial.barHeight}px`);
  expect(initial.scrollPadStart).toBeGreaterThanOrEqual(
    initial.headerHeight + initial.barHeight + 15,
  );

  // Start at the Sources drawer trigger below the article and Shift+Tab back through article links.
  const sourcesBtn = page
    .getByRole("region", { name: "Fuentes" })
    .getByRole("button", { name: /Ver las \d+ fuentes|Ver la fuente/ });
  await sourcesBtn.focus();

  let sawCitation28 = false;
  const obscured: string[] = [];

  for (let step = 0; step < 80; step++) {
    await page.keyboard.press("Shift+Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      const inBar = el.closest("[data-mobile-guide-bar]") !== null;
      const inArticle = el.closest("article") !== null;
      const bar = document.querySelector("[data-mobile-guide-bar]") as HTMLElement;
      const header = document.querySelector("header") as HTMLElement;
      const stickyBottom = Math.max(
        header.getBoundingClientRect().bottom,
        bar.getBoundingClientRect().bottom,
      );
      const rect = el.getBoundingClientRect();
      return {
        text: (el.textContent ?? "").trim(),
        inBar,
        inArticle,
        top: rect.top,
        stickyBottom,
      };
    });
    if (!info) break;
    if (info.inBar) break;
    if (info.inArticle) {
      if (info.text.includes("28")) sawCitation28 = true;
      if (info.top < info.stickyBottom - 1) {
        obscured.push(
          `${info.text || "(unnamed)"}: top=${Math.round(info.top)} < stickyBottom=${Math.round(info.stickyBottom)}`,
        );
      }
    }
  }

  expect(sawCitation28).toBe(true);
  expect(obscured).toEqual([]);

  // Widening to desktop (>= 60rem) hides MobileGuideBar and resets root scroll-padding-block-start.
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(guideBar).toBeHidden();
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.style.getPropertyValue("--top-sticky-h").trim()),
    )
    .toBe("");
  const desktopPad = await page.evaluate(() =>
    parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart),
  );
  expect(desktopPad).toBeCloseTo(76, 0);

  // Navigating away while at phone width also cleans up --top-sticky-h.
  await page.setViewportSize({ width: 375, height: 812 });
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.style.getPropertyValue("--top-sticky-h").trim()),
    )
    .toMatch(/^\d+px$/);
  await page.goto("/");
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.style.getPropertyValue("--top-sticky-h").trim()),
    )
    .toBe("");
  const homePad = await page.evaluate(() =>
    parseFloat(getComputedStyle(document.documentElement).scrollPaddingBlockStart),
  );
  expect(homePad).toBeCloseTo(76, 0);
});

test("steady-state scrolling executes 0 getComputedStyle and 0 getBoundingClientRect calls", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const state = { recording: false, gcs: 0, gbcr: 0 };
    const origGCS = window.getComputedStyle.bind(window);
    window.getComputedStyle = (...args) => {
      if (state.recording) state.gcs += 1;
      return origGCS(...args);
    };
    const origGBCR = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (...args) {
      if (state.recording) state.gbcr += 1;
      return origGBCR.apply(this, args);
    };
    (window as unknown as Record<string, unknown>).__guideScrollAudit = {
      start: () => {
        state.gcs = 0;
        state.gbcr = 0;
        state.recording = true;
      },
      stop: () => {
        state.recording = false;
        return { gcs: state.gcs, gbcr: state.gbcr };
      },
    };
  });

  await page.emulateMedia({ reducedMotion: "reduce" });

  for (const path of ["/industrias/banca-de-inversion/ejercicio", "/preparacion/cv"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);

    const maxScroll = await page.evaluate(() =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
    );
    expect(maxScroll, path).toBeGreaterThan(200);

    let totalGcs = 0;
    let totalGbcr = 0;
    for (let i = 1; i <= 8; i++) {
      const y = Math.round((maxScroll * i) / 8);
      await page.evaluate(() =>
        (
          window as unknown as { __guideScrollAudit: { start: () => void } }
        ).__guideScrollAudit.start(),
      );
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.evaluate(
        () =>
          new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      const counts = await page.evaluate(() =>
        (
          window as unknown as {
            __guideScrollAudit: { stop: () => { gcs: number; gbcr: number } };
          }
        ).__guideScrollAudit.stop(),
      );
      totalGcs += counts.gcs;
      totalGbcr += counts.gbcr;
    }

    expect(totalGcs, `${path}: getComputedStyle during steady-state scroll`).toBe(0);
    expect(totalGbcr, `${path}: getBoundingClientRect during steady-state scroll`).toBe(0);

    const read = await page
      .locator("[data-reading-progress]")
      .evaluate((el) => Number(el.style.getPropertyValue("--read") || "0"));
    expect(read, `${path}: reading progress at bottom`).toBeGreaterThan(0.9);

    const activeHref = await page.evaluate(
      () =>
        document
          .querySelector('nav[aria-label="En esta página"] a[aria-current="location"]')
          ?.getAttribute("href") ?? null,
    );
    expect(activeHref, `${path}: active heading at bottom`).toBeTruthy();
  }
});

test("cached scroll geometry refreshes after toggling reading size, focus mode, and notes", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "desktop study toolbar + sticky rail check");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1400, height: 800 });
  await page.goto("/industrias/banca-de-inversion/ejercicio");
  await page.waitForLoadState("networkidle");

  // Toggle large reading text size and open chapter notes to shift heading offsets downward.
  await page.getByRole("button", { name: "Texto grande" }).click();
  await page.getByRole("button", { name: /Guardar/ }).click();
  await expect(page.getByRole("region", { name: "Notas y marcador del capítulo" })).toBeVisible();

  // Allow ResizeObserver invalidation + rAF re-measurement to flush.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );

  // Scroll to the bottom and verify progress reaches ~1 and the final heading is active.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  const bar = page.locator("[data-reading-progress]");
  await expect
    .poll(() => bar.evaluate((el) => Number(el.style.getPropertyValue("--read") || "0")))
    .toBeGreaterThan(0.9);

  const rail = page.locator('nav[aria-label="En esta página"]').filter({ visible: true });
  await expect(rail.getByRole("link").last()).toHaveAttribute("aria-current", "location");

  // Scroll back to top and toggle focus mode on, then verify scrolling still updates progress.
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect
    .poll(() => bar.evaluate((el) => Number(el.style.getPropertyValue("--read") || "0")))
    .toBeLessThan(0.05);

  await page.getByRole("button", { name: "Foco" }).click();
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect
    .poll(() => bar.evaluate((el) => Number(el.style.getPropertyValue("--read") || "0")))
    .toBeGreaterThan(0.9);
});
