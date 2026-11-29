// Wave 4 R1 visual audit capture: every public route at 1280 and 375 px, light and dark,
// plus open states (header dropdown, mobile menu, palette, posting dialog, toast), and
// per-page metrics (horizontal overflow, console errors, low-contrast text).
// Usage: start the built app (`npm run build && npx next start -p 3100`), then
//   node e2e/capture-v5.mjs [outDir] [baseURL] [only,comma,slugs]
// Not a test: Playwright's runner ignores it (no .spec suffix).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const outDir = process.argv[2] ?? "docs/screenshots/v5";
const baseURL = process.argv[3] ?? "http://localhost:3100";
const only = process.argv[4]?.split(",");

const INDUSTRIES = {
  "banca-de-inversion": [
    "como-funciona",
    "empresas",
    "el-trabajo",
    "sueldos",
    "proceso",
    "recursos",
    "personas",
  ],
  consultoria: [
    "como-funciona",
    "empresas",
    "el-trabajo",
    "sueldos",
    "proceso",
    "recursos",
    "personas",
    "caso-practico",
    "estrategia",
  ],
  "big-law": [
    "como-funciona",
    "empresas",
    "el-trabajo",
    "sueldos",
    "proceso",
    "recursos",
    "personas",
  ],
};

/** [slug, path] */
const PAGES = [
  ["home", "/"],
  ["industrias", "/industrias"],
  ...Object.entries(INDUSTRIES).flatMap(([ind, secs]) => [
    [`industrias-${ind}`, `/industrias/${ind}`],
    ...secs.map((s) => [`industrias-${ind}-${s}`, `/industrias/${ind}/${s}`]),
  ]),
  ["preparacion", "/preparacion"],
  ["preparacion-entrevistas-de-caso", "/preparacion/entrevistas-de-caso"],
  ["recursos", "/recursos"],
  ["empezar", "/empezar"],
  ["diagnostico", "/diagnostico"],
  ["encaje", "/encaje"],
  ["candidaturas", "/candidaturas"],
  ["calendario", "/calendario"],
  ["practica", "/practica"],
  ["ofertas", "/ofertas"],
  ["contribuir", "/contribuir"],
  ["legal-aviso-legal", "/legal/aviso-legal"],
  ["legal-cookies", "/legal/cookies"],
  ["legal-privacidad", "/legal/privacidad"],
  ["legal-terminos", "/legal/terminos"],
  ["entrar", "/entrar"],
  ["cuenta", "/cuenta"],
  ["alertas-baja", "/alertas/baja"],
  ["404", "/esta-ruta-no-existe"],
];

const VIEWPORTS = [
  ["1280", { width: 1280, height: 800 }],
  ["375", { width: 375, height: 812 }],
];
const THEMES = ["light", "dark"];

/** Runs in the page: overflow + contrast findings. */
function measure() {
  const de = document.documentElement;
  const vw = de.clientWidth;
  const overflowers = [];
  for (const el of document.querySelectorAll("body *")) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > vw + 1 || r.left < -1) {
      // skip children of an element that clips/scrolls on purpose
      let p = el.parentElement;
      let clipped = false;
      while (p && p !== document.body) {
        const o = getComputedStyle(p);
        if (/(auto|scroll|hidden|clip)/.test(o.overflowX)) {
          clipped = true;
          break;
        }
        p = p.parentElement;
      }
      if (!clipped && overflowers.length < 8)
        overflowers.push(
          `${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} right=${Math.round(r.right)} w=${Math.round(r.width)}`,
        );
    }
  }
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const rgba = (c) => {
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = "#000";
    cx.fillStyle = c;
    cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const lum = ([r, g, b]) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const bgOf = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if (s.backgroundImage !== "none") return null; // gradient/image: skip
      const c = rgba(s.backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] >= 1) break;
    }
    let base = [255, 255, 255];
    for (const c of layers.reverse())
      base = base.map((v, i) => Math.round(c[i] * c[3] + v * (1 - c[3])));
    return base;
  };
  const low = [];
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const t = n.textContent.trim();
    if (t.length < 2) continue;
    const el = n.parentElement;
    if (!el || seen.has(el)) continue;
    seen.add(el);
    const s = getComputedStyle(el);
    if (s.visibility === "hidden" || s.display === "none" || +s.opacity === 0) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const fg = rgba(s.color);
    const bg = bgOf(el);
    if (!bg) continue;
    const fgc = fg.slice(0, 3).map((v, i) => Math.round(v * fg[3] + bg[i] * (1 - fg[3])));
    const [a, b] = [lum(fgc), lum(bg)];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const px = parseFloat(s.fontSize);
    const big = px >= 24 || (px >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (big ? 3 : 4.5))
      low.push(
        `${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} "${t.slice(0, 28)}" ${ratio.toFixed(2)} ${px}px`,
      );
  }
  const h1 = document.querySelector("h1");
  const hs = h1 ? getComputedStyle(h1) : null;
  const main = document.querySelector("main");
  return {
    scrollW: de.scrollWidth,
    clientW: vw,
    height: de.scrollHeight,
    overflowers,
    lowContrast: low.slice(0, 12),
    lowContrastCount: low.length,
    h1: hs && {
      text: h1.textContent.trim().slice(0, 50),
      size: hs.fontSize,
      weight: hs.fontWeight,
      top: Math.round(h1.getBoundingClientRect().top + scrollY),
    },
    mainPadTop: main ? getComputedStyle(main).paddingTop : null,
  };
}

mkdirSync(outDir, { recursive: true });
const metrics = {};
const browser = await chromium.launch();

async function setup(ctx, theme) {
  await ctx.addInitScript((t) => {
    try {
      if (t === "dark") localStorage.setItem("theme", "dark");
      else localStorage.removeItem("theme");
      // keep the cookie banner / announcements from covering captures differently per run
    } catch {}
  }, theme);
}

async function shot(page, name, fullPage = true) {
  await page.screenshot({
    path: join(outDir, `${name}.jpg`),
    fullPage,
    type: "jpeg",
    quality: 45,
  });
}

for (const [vpName, viewport] of VIEWPORTS) {
  for (const theme of THEMES) {
    const ctx = await browser.newContext({
      viewport,
      colorScheme: theme,
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
      hasTouch: vpName === "375",
    });
    await setup(ctx, theme);
    const page = await ctx.newPage();
    const errors = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 160));
    });
    page.on("pageerror", (e) => errors.push("pageerror: " + String(e).slice(0, 160)));

    for (const [slug, path] of PAGES.filter(([s]) => !only || only.includes(s))) {
      errors.length = 0;
      try {
        const resp = await page.goto(baseURL + path, { waitUntil: "load" });
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(250);
        // trigger lazy "Reveal" sections: scroll through once, then back to top
        await page.evaluate(async () => {
          const step = innerHeight * 0.8;
          for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
            scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 40));
          }
          scrollTo(0, 0);
        });
        await page.waitForTimeout(200);
        const m = await page.evaluate(measure);
        const dataTheme = await page.evaluate(() => document.documentElement.dataset.theme ?? "");
        metrics[`${slug}_${vpName}_${theme}`] = {
          path,
          status: resp?.status(),
          finalUrl: page.url().replace(baseURL, ""),
          dataTheme,
          consoleErrors: [...errors],
          ...m,
        };
        await shot(page, `${slug}_${vpName}_${theme}`);
        console.log(slug, vpName, theme, m.height, m.scrollW > m.clientW ? "OVERFLOW" : "");
      } catch (e) {
        console.log("FAIL", slug, vpName, theme, String(e).slice(0, 120));
      }
    }

    // ---- open states ----
    const st = (n) => `state-${n}_${vpName}_${theme}`;
    const run = async (n, fn) => {
      try {
        await fn();
        await page.waitForTimeout(350);
        await shot(page, st(n), false);
        console.log("state", n, vpName, theme);
      } catch (e) {
        console.log("FAIL state", n, vpName, theme, String(e).slice(0, 120));
      }
    };
    if (!only || only.includes("states")) {
      if (vpName === "1280") {
        await run("header-dropdown", async () => {
          await page.goto(baseURL + "/", { waitUntil: "load" });
          await page
            .getByRole("button", { name: /industrias/i })
            .first()
            .click();
        });
        await run("palette", async () => {
          await page.goto(baseURL + "/", { waitUntil: "load" });
          await page.keyboard.press("Control+k");
          await page.getByRole("dialog").waitFor();
          await page.keyboard.type("banca");
        });
      } else {
        await run("mobile-menu", async () => {
          await page.goto(baseURL + "/", { waitUntil: "load" });
          await page.getByRole("button", { name: /menú/i }).first().click();
        });
        await run("palette", async () => {
          await page.goto(baseURL + "/", { waitUntil: "load" });
          await page.getByRole("button", { name: "Buscar" }).first().click();
          await page.getByRole("dialog").waitFor();
        });
      }
      // /ofertas has no postings in a fresh build (the table is filled by a daily job), so the
      // posting dialog is unreachable here; the compare dialog on /industrias stands in for it.
      await run("compare-dialog", async () => {
        await page.goto(baseURL + "/industrias", { waitUntil: "load" });
        await page
          .getByRole("button", { name: /^Comparar/ })
          .first()
          .click();
        await page.getByRole("dialog").waitFor();
      });
      await run("toast", async () => {
        await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: baseURL });
        await page.goto(baseURL + "/industrias/consultoria", { waitUntil: "load" });
        await page
          .getByRole("button", { name: /Copiar enlace/ })
          .first()
          .click();
        await page
          .getByText(/Enlace copiado|No se pudo copiar/)
          .first()
          .waitFor();
      });
      await run("tracker-empty-or-filled", async () => {
        await page.goto(baseURL + "/candidaturas", { waitUntil: "load" });
      });
    }
    await ctx.close();
  }
}
await browser.close();
if (!only) writeFileSync(join(outDir, "metrics.json"), JSON.stringify(metrics, null, 1));
console.log("done", Object.keys(metrics).length, "pages measured");
