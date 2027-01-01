// Build regression gate: verifies that industry chapter routes stay split per industry and that
// industry-specific CSS modules (firms.module.css, guide-visuals.module.css) and prep-guide
// message.module.css do not hoist into unrelated routes.
//
// Usage: node scripts/check-css-isolation.mjs [nextDir]

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const INDUSTRY_SLUGS = [
  "consultoria",
  "inteligencia-artificial",
  "data-science",
  "private-equity",
  "banca-de-inversion",
  "big-law",
  "emprendimiento",
];

/**
 * Unique CSS module selector tokens emitted by Turbopack (`<hash>_<className>`).
 * Each rule declares which routes are allowed to load that stylesheet.
 */
const CSS_ISOLATION_RULES = [
  {
    name: "firms.module.css",
    pattern: /_[A-Za-z0-9_-]*_filterBox\b|\.[A-Za-z0-9_-]+_filterBox\b/,
    allowedRoutes: new Set(["/industrias/consultoria/[seccion]"]),
  },
  {
    name: "consulting/guide-visuals.module.css",
    pattern: /\.[A-Za-z0-9_-]+_ladder\b/,
    allowedRoutes: new Set(["/industrias/consultoria/[seccion]"]),
  },
  {
    name: "banca-de-inversion/guide-visuals.module.css",
    pattern: /\.[A-Za-z0-9_-]+_flow\b/,
    allowedRoutes: new Set(["/industrias/banca-de-inversion/[seccion]"]),
  },
  {
    name: "banca-de-inversion or big-law guide-visuals.module.css",
    pattern: /\.[A-Za-z0-9_-]+_pay\b/,
    allowedRoutes: new Set([
      "/industrias/banca-de-inversion/[seccion]",
      "/industrias/big-law/[seccion]",
    ]),
  },
  {
    name: "message.module.css",
    pattern: /\.[A-Za-z0-9_-]+_message\b/,
    allowedRoutes: new Set([
      "/industrias/consultoria/[seccion]",
      "/industrias/banca-de-inversion/[seccion]",
      "/industrias/big-law/[seccion]",
      "/preparacion/guias/networking",
    ]),
  },
];

function readManifestCss(manifestPath) {
  globalThis.__RSC_MANIFEST = {};
  new Function(fs.readFileSync(manifestPath, "utf8"))();
  const manifest = Object.values(globalThis.__RSC_MANIFEST)[0];
  const cssFiles = new Set();
  for (const list of Object.values(manifest?.entryCSSFiles ?? {})) {
    for (const entry of list) {
      cssFiles.add(typeof entry === "string" ? entry : entry.path);
    }
  }
  return [...cssFiles];
}

function findManifest(appDir, route) {
  const rel = route.replace(/^\/+/, "");
  const candidates = [
    path.join(appDir, "(public)", rel, "page_client-reference-manifest.js"),
    path.join(appDir, rel, "page_client-reference-manifest.js"),
  ];
  return candidates.find((file) => fs.existsSync(file));
}

/**
 * Verifies per-industry route splitting and CSS isolation across industry chapter routes and
 * preparation guide routes in a built `.next` directory.
 * Returns a list of error messages (empty when all checks pass).
 */
export function verifyCssIsolation(nextDir = ".next") {
  const errors = [];
  const appDir = path.join(nextDir, "server", "app");
  if (!fs.existsSync(appDir)) {
    return [`missing ${appDir}: run \`next build\` first`];
  }

  const legacyCrossIndustry = findManifest(appDir, "/industrias/[slug]/[seccion]");
  if (legacyCrossIndustry) {
    errors.push(
      "/industrias/[slug]/[seccion]: cross-industry dynamic route still exists (split per industry)",
    );
  }

  const checkedRoutes = [
    ...INDUSTRY_SLUGS.map((slug) => `/industrias/${slug}/[seccion]`),
    "/preparacion/guias/[guia]",
    "/preparacion/guias/networking",
  ];

  const cssCache = new Map();
  function readCss(relPath) {
    if (!cssCache.has(relPath)) {
      const fullPath = path.join(nextDir, relPath);
      cssCache.set(relPath, fs.existsSync(fullPath) ? fs.readFileSync(fullPath, "utf8") : "");
    }
    return cssCache.get(relPath);
  }

  for (const route of checkedRoutes) {
    const manifestPath = findManifest(appDir, route);
    if (!manifestPath) {
      errors.push(`${route}: route client-reference manifest missing`);
      continue;
    }

    const cssFiles = readManifestCss(manifestPath);
    const combinedCss = cssFiles.map(readCss).join("\n");

    for (const rule of CSS_ISOLATION_RULES) {
      if (!rule.allowedRoutes.has(route) && rule.pattern.test(combinedCss)) {
        errors.push(`${route}: hoisted ${rule.name} into unrelated route`);
      }
    }
  }

  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const nextDir = process.argv[2] ?? ".next";
  const errors = verifyCssIsolation(nextDir);
  if (errors.length > 0) {
    for (const err of errors) console.error(`::error::${err}`);
    process.exit(1);
  }
  console.log(
    `OK: all ${INDUSTRY_SLUGS.length} industry chapter routes and preparation guide routes pass CSS isolation.`,
  );
}
