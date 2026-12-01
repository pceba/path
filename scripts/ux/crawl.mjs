// Throwaway A1 crawler: walks the running build at 1280 and 375 px and records, per page, the
// title, H1, eyebrow, status, redirect target and every internal link grouped by page region.
// The shell (header menus, phone menu, bottom bar sheet, palette) is opened once per viewport.
//
// Usage: BASE_URL=http://localhost:5110 node scripts/ux/crawl.mjs
// Output: scripts/ux/out/crawl-<width>.json (not committed; docs/ux/link-graph.json is derived).
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";

const BASE = process.env.BASE_URL ?? "http://localhost:5110";
const OUT = path.join("scripts", "ux", "out");
fs.mkdirSync(OUT, { recursive: true });

const VIEWPORTS = [
  { width: 1280, height: 800, mobile: false },
  { width: 375, height: 812, mobile: true },
];

/** Routes that exist in code but may have no inbound link: always visited, to check them too. */
const SEEDS = [
  "/",
  "/industrias",
  "/industrias/consultoria",
  "/industrias/inteligencia-artificial",
  "/preparacion",
  "/preparacion/cv-y-carta",
  "/recursos",
  "/empezar",
  "/diagnostico",
  "/encaje",
  "/cv",
  "/practica",
  "/candidaturas",
  "/semana",
  "/ofertas",
  "/calendario",
  "/contribuir",
  "/entrar",
  "/entrar?modo=crear",
  "/cuenta",
  "/cuenta/alertas",
  "/cuenta/bienvenida",
  "/cuenta/exportar",
  "/cuenta/encaje",
  "/alertas/baja",
  "/legal/aviso-legal",
  "/legal/cookies",
  "/legal/privacidad",
  "/legal/terminos",
  "/dev/ui",
  "/dev/art",
  "/dev/encaje",
  "/dev/home-v7",
  "/no-existe",
];

const norm = (u) => {
  const url = new URL(u, BASE);
  if (url.origin !== new URL(BASE).origin) return null;
  url.hash = "";
  return url.pathname.replace(/\/$/, "") + url.search || "/";
};

/** Runs in the page: every <a href> with its region, visibility and accessible text. */
function collectLinks() {
  const regionOf = (a) => {
    if (a.closest("#menu-movil")) return "phone-menu";
    if (a.getAttribute("href") === "#contenido") return "skip-link";
    if (a.closest(".inverse") && !a.closest("main") && !a.closest("footer")) return "announcement";
    if (a.closest('nav[aria-label="Barra inferior"]')) return "bottom-bar";
    if (a.closest("dialog, [role=dialog]"))
      return a.closest('[aria-label="Resultados"], [role=listbox]') ? "palette" : "dialog";
    if (a.closest("header") && a.closest("header").className.includes("header")) {
      if (a.closest("main")) return "main";
      return "header";
    }
    if (a.closest("footer")) return "footer";
    if (a.closest('[class*="nnouncement"]')) return "announcement";
    if (a.closest('nav[aria-label="Migas de pan"], nav[aria-label*="igas"]')) return "breadcrumb";
    if (a.closest("main")) return "main";
    return "other";
  };
  return [...document.querySelectorAll("a[href]")].map((a) => {
    const r = a.getBoundingClientRect();
    const cs = getComputedStyle(a);
    return {
      href: a.getAttribute("href"),
      text: (a.getAttribute("aria-label") || a.innerText || a.textContent || "")
        .replace(/\s+/g, " ")
        .trim(),
      region: regionOf(a),
      visible: r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none",
      external: /^https?:\/\//.test(a.getAttribute("href")),
      current: a.getAttribute("aria-current") || null,
    };
  });
}

function pageFacts() {
  const h1 = document.querySelector("h1");
  const eb = h1?.previousElementSibling;
  const crumbs = [
    ...document.querySelectorAll('nav[aria-label="Migas de pan"] li, nav[aria-label*="igas"] li'),
  ].map((l) => l.textContent.trim());
  const heads = [...document.querySelectorAll("main h2")].map((h) =>
    h.textContent.replace(/\s+/g, " ").trim(),
  );
  return {
    title: document.title,
    h1: h1 ? h1.textContent.replace(/\s+/g, " ").trim() : null,
    eyebrow: eb && eb.tagName !== "H1" ? eb.textContent.replace(/\s+/g, " ").trim() : null,
    crumbs,
    h2: heads,
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    lang: document.documentElement.lang,
    robots: document.querySelector('meta[name="robots"]')?.content ?? null,
    canonical: document.querySelector('link[rel="canonical"]')?.href ?? null,
    ctas: [...document.querySelectorAll("main a.btn, main [class*=button], main button")]
      .slice(0, 8)
      .map((b) => b.textContent.replace(/\s+/g, " ").trim())
      .filter(Boolean),
  };
}

async function openShell(page, vp) {
  const shell = { menus: {}, phoneMenu: [], toolsSheet: [], palette: [], paletteGroups: [] };
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  if (!vp.mobile) {
    const triggers = page.locator("header button[data-menu-trigger]");
    const n = await triggers.count();
    for (let i = 0; i < n; i++) {
      const t = triggers.nth(i);
      const label = (await t.textContent()).trim();
      await t.hover();
      await page.waitForTimeout(250);
      shell.menus[label] = (await page.evaluate(collectLinks)).filter(
        (l) => l.region === "header" && l.visible,
      );
      await page.mouse.move(640, 600);
      await page.waitForTimeout(300);
    }
    shell.headerAlways = (await page.evaluate(collectLinks)).filter(
      (l) => l.region === "header" && l.visible,
    );
    await page.keyboard.press("Control+k");
  } else {
    await page.locator("header button", { hasText: "Menú" }).click();
    await page.waitForTimeout(300);
    shell.phoneMenu = (await page.evaluate(collectLinks)).filter(
      (l) => l.region === "phone-menu" && l.visible,
    );
    await page.keyboard.press("Escape");
    await page.waitForTimeout(200);
    await page
      .locator('nav[aria-label="Barra inferior"] button', { hasText: "Herramientas" })
      .click();
    await page.waitForTimeout(400);
    shell.toolsSheet = (await page.evaluate(collectLinks)).filter(
      (l) => l.region === "dialog" && l.visible,
    );
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    shell.bottomBar = (await page.evaluate(collectLinks)).filter((l) => l.region === "bottom-bar");
    shell.bottomBarButtons = await page.evaluate(() =>
      [...document.querySelectorAll('nav[aria-label="Barra inferior"] button')].map((b) =>
        b.textContent.trim(),
      ),
    );
    await page.locator('nav[aria-label="Barra inferior"] button', { hasText: "Buscar" }).click();
  }
  await page.waitForSelector('[role="combobox"]', { timeout: 8000 });
  await page.waitForTimeout(300);
  shell.palette = await page.evaluate(() =>
    [...document.querySelectorAll('[role="option"]')].map((o) => ({
      text: o.innerText.replace(/\s+/g, " ").trim(),
      href: o.getAttribute("href") ?? o.querySelector("a")?.getAttribute("href") ?? null,
      tag: o.tagName,
    })),
  );
  shell.paletteGroups = await page.evaluate(() =>
    [...document.querySelectorAll('[role="group"]')].map((g) => g.textContent.trim().slice(0, 40)),
  );
  shell.paletteEmptyHint = await page.evaluate(
    () => document.querySelector('[role="combobox"]')?.getAttribute("placeholder") ?? null,
  );
  // A typed query, to document what the palette finds for the common words.
  const probes = {};
  for (const q of ["cv", "empezar", "encaje", "alertas", "semana", "preparacion", "ofertas"]) {
    await page.fill('[role="combobox"]', q);
    await page.waitForTimeout(120);
    probes[q] = await page.evaluate(() =>
      [...document.querySelectorAll('[role="option"]')]
        .slice(0, 6)
        .map((o) => o.innerText.replace(/\s+/g, " ").trim().slice(0, 60)),
    );
  }
  shell.paletteProbes = probes;
  await page.keyboard.press("Escape");
  return shell;
}

async function crawlViewport(browser, vp) {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    hasTouch: vp.mobile,
    isMobile: vp.mobile,
  });
  const page = await ctx.newPage();
  const consoleErrors = [];
  page.on("console", (m) => {
    if (m.type() === "error") consoleErrors.push({ url: page.url(), text: m.text().slice(0, 200) });
  });

  const result = { viewport: vp, base: BASE, pages: {}, shell: null, errors: consoleErrors };
  result.shell = await openShell(page, vp);

  const queue = SEEDS.map((s) => norm(s));
  const seen = new Set();
  const seenPaths = new Set(); // BFS follows each path once (filter query variants are recorded, not crawled)
  while (queue.length && seen.size < 200) {
    const route = queue.shift();
    if (!route || seen.has(route)) continue;
    seen.add(route);
    seenPaths.add(route.split("?")[0]);
    const resp = await page
      .goto(BASE + route, { waitUntil: "networkidle" })
      .catch((e) => ({ err: String(e) }));
    if (resp?.err) {
      result.pages[route] = { error: resp.err };
      continue;
    }
    const chain = [];
    for (let r = resp.request(); r; r = r.redirectedFrom())
      chain.unshift(`${r.url().replace(BASE, "")}`);
    const status = resp.status();
    const finalUrl = norm(page.url());
    const facts = await page.evaluate(pageFacts);
    const links = await page.evaluate(collectLinks);
    result.pages[route] = {
      status,
      finalUrl,
      redirectChain: chain.length > 1 ? chain : undefined,
      ...facts,
      links,
    };
    for (const l of links) {
      if (l.external) continue;
      const n = norm(l.href);
      if (
        n &&
        !seen.has(n) &&
        !seenPaths.has(n.split("?")[0]) &&
        !n.startsWith("/_next") &&
        !/\.(png|jpe?g|svg|webp|ico|xml|txt|webmanifest)$/.test(n.split("?")[0])
      )
        queue.push(n);
    }
  }
  await ctx.close();
  return result;
}

const browser = await chromium.launch();
for (const vp of VIEWPORTS) {
  const res = await crawlViewport(browser, vp);
  fs.writeFileSync(path.join(OUT, `crawl-${vp.width}.json`), JSON.stringify(res, null, 1));
  console.log(
    vp.width,
    "pages:",
    Object.keys(res.pages).length,
    "console errors:",
    res.errors.length,
  );
}
await browser.close();
