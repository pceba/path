// Bundle budget gate. Run after `next build` (CI does, see .github/workflows/ci.yml).
//
// Next 16 (Turbopack) no longer prints First Load JS per route, so this reads the build output:
//   First Load JS(route)  = root main files (not the nomodule polyfills) + every chunk in the
//                           route's page_client-reference-manifest `entryJSFiles` (layouts + page +
//                           error boundaries), gzipped.
//   First Load CSS(route) = every stylesheet in the route's page_client-reference-manifest
//                           `entryCSSFiles`, gzipped.
// Rules:
//   1. No route may exceed BUDGET_KB (gzip) of First Load JS.
//   2. No route may exceed CSS_BUDGET_KB (gzip) of First Load CSS.
//   3. None of the WASM engines (`cw_match_wasm`, `cw_cv_wasm`, or `cw_pdf_wasm`) may be part of
//      any route's First Load JS, except the routes in WASM_ALLOWED. Dynamic imports are not in
//      `entryJSFiles`, so they pass by construction; a static import fails.
//   4. Each committed `.wasm` binary stays within its gzipped size budget.
// Usage: node scripts/bundle-budget.mjs [--json]
//        (BUDGET_KB overrides JS default 200; CSS_BUDGET_KB overrides CSS default 35)

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { verifyCssIsolation } from "./check-css-isolation.mjs";
import { verifyStaticRoutes } from "./check-static-routes.mjs";

const NEXT = ".next";
const BUDGET_KB = Number(process.env.BUDGET_KB ?? 200);
const CSS_BUDGET_KB = Number(process.env.CSS_BUDGET_KB ?? 35);
const WASM_ALLOWED = new Set(["/encaje", "/dev/encaje"]); // /dev/* only exists outside production
const WASM_BUDGETS = [
  { file: "src/lib/wasm/cw_match_wasm_bg.wasm", maxKb: 160 },
  { file: "src/lib/wasm/cw_cv_wasm_bg.wasm", maxKb: 250 },
  { file: "src/lib/wasm/cw_pdf_wasm_bg.wasm", maxKb: 700 },
];

const gz = new Map();
function gzSize(rel) {
  if (!gz.has(rel))
    gz.set(rel, zlib.gzipSync(fs.readFileSync(path.join(NEXT, rel)), { level: 9 }).length);
  return gz.get(rel);
}

const build = JSON.parse(fs.readFileSync(path.join(NEXT, "build-manifest.json"), "utf8"));
// polyfillFiles are `nomodule` (legacy browsers only), so they are not part of First Load JS.
const shared = build.rootMainFiles.filter((f) => f.endsWith(".js"));

// Chunks that contain or (one level up) import the WASM glue.
const chunkDir = path.join(NEXT, "static/chunks");
const chunkNames = fs.readdirSync(chunkDir).filter((f) => f.endsWith(".js"));
const text = Object.fromEntries(
  chunkNames.map((f) => [f, fs.readFileSync(path.join(chunkDir, f), "utf8")]),
);
const wasmChunks = new Set(chunkNames.filter((f) => /cw_(?:match_|cv_|pdf_)?wasm/.test(text[f])));
// Iterate over a snapshot: growing the set while scanning made the result depend on hash order.
const glue = [...wasmChunks];
for (const f of chunkNames) {
  if (glue.some((w) => text[f].includes(w))) wasmChunks.add(f);
}
const wasmRel = new Set([...wasmChunks].map((f) => `static/chunks/${f}`));

// Every route with a client-reference manifest.
const appDir = path.join(NEXT, "server/app");
const manifests = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === "page_client-reference-manifest.js") manifests.push(p);
  }
})(appDir);

const rows = [];
for (const file of manifests) {
  globalThis.__RSC_MANIFEST = {};
  new Function(fs.readFileSync(file, "utf8"))();
  const m = Object.values(globalThis.__RSC_MANIFEST)[0];
  const files = new Set(shared);
  for (const list of Object.values(m.entryJSFiles ?? {})) for (const f of list) files.add(f);
  const cssFiles = new Set();
  for (const list of Object.values(m.entryCSSFiles ?? {})) {
    for (const f of list) cssFiles.add(typeof f === "string" ? f : f.path);
  }
  // "/(public)/industrias/[slug]/page" -> "/industrias/[slug]"
  const route =
    "/" +
    path
      .relative(appDir, path.dirname(file))
      .split(path.sep)
      .filter((s) => !/^\(.*\)$/.test(s))
      .join("/");
  const bytes = [...files].reduce((n, f) => n + gzSize(f), 0);
  const cssBytes = [...cssFiles].reduce((n, f) => n + gzSize(f), 0);
  const wasm = [...files].some((f) => wasmRel.has(f));
  rows.push({
    route: route === "/" ? "/" : route.replace(/\/$/, ""),
    kb: +(bytes / 1024).toFixed(1),
    cssKb: +(cssBytes / 1024).toFixed(1),
    wasm,
  });
}
rows.sort((a, b) => b.kb - a.kb);

if (process.argv.includes("--json")) console.log(JSON.stringify(rows, null, 1));
else
  for (const r of rows)
    console.log(
      `${String(r.kb).padStart(7)} kB JS  ${String(r.cssKb).padStart(5)} kB CSS  ${r.route}${r.wasm ? "  [WASM]" : ""}`,
    );

const errors = [];
for (const r of rows) {
  if (r.kb > BUDGET_KB) errors.push(`${r.route}: First Load JS ${r.kb} kB > ${BUDGET_KB} kB`);
  if (r.cssKb > CSS_BUDGET_KB)
    errors.push(`${r.route}: First Load CSS ${r.cssKb} kB > ${CSS_BUDGET_KB} kB`);
  if (r.wasm && !WASM_ALLOWED.has(r.route))
    errors.push(`${r.route}: WASM engine in First Load JS (use a click-only dynamic import)`);
}
for (const { file, maxKb } of WASM_BUDGETS) {
  if (!fs.existsSync(file)) {
    errors.push(`missing WASM artifact: ${file}`);
    continue;
  }
  const gzBytes = zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length;
  const gzKb = +(gzBytes / 1024).toFixed(1);
  if (!process.argv.includes("--json")) {
    console.log(`${String(gzKb).padStart(7)} kB  ${file} (budget ${maxKb} kB gzip)`);
  }
  if (gzKb > maxKb) {
    errors.push(`${file}: gzipped WASM ${gzKb} kB > ${maxKb} kB`);
  }
}
errors.push(...verifyStaticRoutes(NEXT));
errors.push(...verifyCssIsolation(NEXT));
if (rows.length === 0) errors.push("no route manifests found: did `next build` run?");
if (errors.length) {
  for (const e of errors) console.error(`::error::${e}`);
  process.exit(1);
}
const maxCssKb = rows.reduce((m, r) => Math.max(m, r.cssKb), 0);
console.log(
  `\nOK: ${rows.length} routes, max JS ${rows[0].kb} kB (budget ${BUDGET_KB} kB), max CSS ${maxCssKb} kB (budget ${CSS_BUDGET_KB} kB), WASM only where allowed.`,
);
