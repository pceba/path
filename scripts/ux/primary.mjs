// Throwaway A1: the first interactive elements of <main> that sit above the fold, per route and width.
import fs from "node:fs";
import { chromium } from "@playwright/test";
const BASE = process.env.BASE_URL ?? "http://localhost:5110";
const ROUTES = [
  "/",
  "/industrias",
  "/industrias/consultoria",
  "/industrias/consultoria/proceso",
  "/industrias/inteligencia-artificial",
  "/preparacion",
  "/preparacion/networking",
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
  "/alertas/baja",
  "/legal/privacidad",
  "/dev/ui",
  "/dev/art",
  "/no-existe",
];
const out = {};
const b = await chromium.launch();
for (const [w, h] of [
  [1280, 800],
  [375, 812],
]) {
  const ctx = await b.newContext({
    viewport: { width: w, height: h },
    isMobile: w < 500,
    hasTouch: w < 500,
  });
  const p = await ctx.newPage();
  for (const r of ROUTES) {
    await p.goto(BASE + r, { waitUntil: "networkidle" });
    out[`${w}${r}`] = await p.evaluate((fold) => {
      const els = [
        ...document.querySelectorAll(
          "main a[href], main button, main [role=button], main input, main select, main textarea, main summary",
        ),
      ];
      return els
        .map((e) => ({ e, r: e.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && r.height > 0 && r.top < fold && r.bottom > 0)
        .slice(0, 6)
        .map(
          ({ e }) =>
            `${e.tagName.toLowerCase()}${e.getAttribute("href") ? "→" + e.getAttribute("href") : ""}: ${(e.innerText || e.getAttribute("aria-label") || e.getAttribute("placeholder") || e.type || "").replace(/\s+/g, " ").trim().slice(0, 50)}`,
        );
    }, h);
  }
  await ctx.close();
}
await b.close();
fs.writeFileSync("scripts/ux/out/primary.json", JSON.stringify(out, null, 1));
for (const [k, v] of Object.entries(out)) console.log(k, "\n   ", v.join("\n    "));
