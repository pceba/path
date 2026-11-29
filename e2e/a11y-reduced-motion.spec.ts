import { expect, test, type Page } from "@playwright/test";
import { openFilters } from "./helpers";

/**
 * Under `prefers-reduced-motion: reduce` nothing animates for longer than 0.01 s: not the home, the
 * tour, count-ups, view transitions, sheets or dialogs. Two independent measures:
 *
 *  - a static pass over the computed style of every element and its ::before / ::after /
 *    ::backdrop (declared `animation-*` and `transition-*` durations), and
 *  - a sampler that reads `document.getAnimations()` on every frame for the whole test, so
 *    animations that only exist while something opens, moves or navigates are caught too
 *    (including the ::view-transition pseudo-elements).
 *
 * A control test runs the same sampler with motion allowed and expects it to see long animations,
 * so a sampler that silently measures nothing cannot make the rest pass.
 */
const LIMIT_MS = 10;

declare global {
  interface Window {
    __long: string[];
    __mutations: string[];
  }
}

/** Starts the per-frame sampler before any page script runs. */
async function installSampler(page: Page) {
  await page.addInitScript((limit) => {
    window.__long = [];
    window.__mutations = [];
    const seen = new Set<string>();
    const describe = (t: Element | null | undefined) =>
      t
        ? `${t.tagName.toLowerCase()}${t.className ? "." + String(t.className).split(" ")[0] : ""}`
        : "?";
    const tick = () => {
      for (const a of document.getAnimations()) {
        const timing = a.effect?.getComputedTiming();
        const duration = typeof timing?.duration === "number" ? timing.duration : 0;
        if (duration <= limit) continue;
        const e = a.effect as KeyframeEffect | null;
        const name =
          (a as CSSAnimation).animationName ?? (a as CSSTransition).transitionProperty ?? "?";
        const key = `${name} ${Math.round(duration)}ms on ${describe(e?.target)}${e?.pseudoElement ?? ""}`;
        if (!seen.has(key)) {
          seen.add(key);
          window.__long.push(key);
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, LIMIT_MS);
}

const longAnimations = (page: Page) => page.evaluate(() => window.__long);

/** Declared durations above the limit, for every element and its pseudo-elements. */
async function declaredDurations(page: Page) {
  return page.evaluate((limit) => {
    const toMs = (list: string) =>
      list.split(",").map((v) => {
        const s = v.trim();
        return s.endsWith("ms") ? parseFloat(s) : parseFloat(s) * 1000;
      });
    const bad = new Set<string>();
    const label = (el: Element, pseudo: string) =>
      `${el.tagName.toLowerCase()}${el.className && typeof el.className === "string" ? "." + el.className.split(" ")[0] : ""}${pseudo}`;
    for (const el of document.querySelectorAll("*")) {
      const pseudos =
        el.tagName === "DIALOG"
          ? ["", "::before", "::after", "::backdrop"]
          : ["", "::before", "::after"];
      for (const pseudo of pseudos) {
        const cs = getComputedStyle(el, pseudo || null);
        const names = cs.animationName.split(",").map((n) => n.trim());
        const durs = toMs(cs.animationDuration);
        names.forEach((n, i) => {
          const d = durs[i % durs.length] ?? 0;
          if (n !== "none" && d > limit) bad.add(`animation ${n} ${d}ms ${label(el, pseudo)}`);
        });
        if (cs.transitionProperty !== "none") {
          const longest = Math.max(...toMs(cs.transitionDuration));
          if (longest > limit)
            bad.add(`transition ${cs.transitionProperty} ${longest}ms ${label(el, pseudo)}`);
        }
      }
    }
    return [...bad];
  }, LIMIT_MS);
}

async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 500) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(40);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
}

const ROUTES = [
  "/",
  "/industrias",
  "/industrias/banca-de-inversion",
  "/diagnostico",
  "/candidaturas",
  "/calendario",
  "/ofertas",
  "/encaje",
  "/practica",
];

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  for (const route of ROUTES) {
    test(`${route}: no declared or running animation over ${LIMIT_MS} ms`, async ({ page }) => {
      await installSampler(page);
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      await scrollThrough(page);
      expect(await declaredDurations(page), "declared durations").toEqual([]);
      expect(await longAnimations(page), "animations seen running").toEqual([]);
    });
  }

  test("home: tour steps, 'Prueba Encaje aquí' and count-ups stay still", async ({ page }) => {
    await installSampler(page);
    await page.addInitScript(() => {
      // Any change to a count-up figure after load would be a tween.
      document.addEventListener("DOMContentLoaded", () => {
        const mo = new MutationObserver((records) => {
          for (const r of records) {
            const el = r.target.parentElement;
            if (el?.closest("[aria-live='off']")) window.__mutations.push(el.textContent ?? "");
          }
        });
        mo.observe(document.body, { subtree: true, characterData: true, childList: true });
      });
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await scrollThrough(page);

    const next = page.getByRole("button", { name: "Siguiente" }).first();
    await next.scrollIntoViewIfNeeded();
    await next.click();
    await next.click();
    await page.getByRole("button", { name: "Anterior" }).first().click();
    // With motion reduced the tour never auto-advances: the progress bar has no animation.
    const bar = await page.evaluate(() => {
      const i = document.querySelector("[data-run] i");
      return i ? getComputedStyle(i).animationName : "none";
    });
    expect(bar).toBe("none");

    const analyse = page.getByRole("button", { name: /^Analizar/ });
    await analyse.scrollIntoViewIfNeeded();
    await analyse.click();
    await expect(page.getByRole("status").filter({ hasText: "Análisis hecho" })).toBeVisible({
      timeout: 15_000,
    });
    await page.waitForTimeout(300);

    expect(await longAnimations(page), "animations seen running").toEqual([]);
    expect(await page.evaluate(() => window.__mutations), "count-up text changes").toEqual([]);
  });

  test("sheets and dialogs open and close without a transition", async ({ page, isMobile }) => {
    await installSampler(page);
    await page.goto("/industrias");
    await page.waitForLoadState("networkidle");

    await page.getByRole("button", { name: "Comparar Big law" }).click();
    const dialog = page.getByRole("dialog", { name: "Comparar Big law" });
    await expect(dialog).toBeVisible();
    expect(await declaredDurations(page), "dialog open").toEqual([]);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await page.keyboard.press("ControlOrMeta+k");
    await expect(page.getByRole("combobox")).toBeVisible();
    await page.keyboard.press("Escape");

    if (isMobile) {
      await page.getByRole("button", { name: "Menú" }).click();
      await expect(page.locator("#menu-movil")).toBeVisible();
      await page.getByRole("button", { name: "Cerrar menú" }).click();
      await page
        .getByRole("navigation", { name: "Barra inferior" })
        .getByRole("button", { name: "Herramientas" })
        .click();
      await expect(page.getByRole("dialog", { name: "Herramientas" })).toBeVisible();
      await page.keyboard.press("Escape");
      await page.goto("/calendario");
      await openFilters(page);
      await expect(page.getByRole("dialog", { name: /^Filtros/ })).toBeVisible();
      await page.keyboard.press("Escape");
    }

    await page.goto("/industrias/banca-de-inversion/sueldos");
    await page
      .getByRole("button", { name: /^Ver (la|las \d+) fuentes?$/ })
      .first()
      .click();
    await expect(page.getByRole("dialog", { name: /^Fuentes/ })).toBeVisible();
    await page.keyboard.press("Escape");

    expect(await longAnimations(page), "animations seen running").toEqual([]);
  });

  test("client navigation (view transition) and the card-to-hero morph are instant", async ({
    page,
  }) => {
    await installSampler(page);
    await page.goto("/industrias");
    await page.waitForLoadState("networkidle");
    await page
      .getByRole("link", { name: /Banca de inversión/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/industrias\/banca-de-inversion/);
    await page.waitForTimeout(500);
    await page.goBack();
    await expect(page).toHaveURL(/\/industrias$/);
    await page.waitForTimeout(500);
    expect(await longAnimations(page), "animations seen running").toEqual([]);
  });

  test("a toast appears and leaves without a timed animation", async ({ page }) => {
    await installSampler(page);
    await page.goto("/industrias/banca-de-inversion");
    await page.getByRole("button", { name: "Copiar enlace" }).first().click();
    const region = page.getByRole("region", { name: "Avisos" });
    await expect(region.getByRole("button", { name: "Cerrar aviso" })).toBeVisible();
    await region.getByRole("button", { name: "Cerrar aviso" }).click();
    await expect(region.getByRole("button", { name: "Cerrar aviso" })).toHaveCount(0);
    expect(await longAnimations(page), "animations seen running").toEqual([]);
  });
});

test("control: with motion allowed the sampler does see long animations", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "no-preference" });
  const page = await context.newPage();
  await installSampler(page);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await scrollThrough(page);
  expect((await longAnimations(page)).length).toBeGreaterThan(0);
  await context.close();
});
