// Build regression gate: discovers all non-parameterized `/(public)/` routes from
// `.next/server/app-paths-manifest.json` and verifies every route outside
// `ALLOWED_DYNAMIC_PUBLIC_ROUTES` is statically prerendered in `.next/prerender-manifest.json`
// with a corresponding `.html` artifact under `.next/server/app/`.
//
// Usage: node scripts/check-static-routes.mjs [nextDir]

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * The only verified request-dependent public routes permitted to render dynamically.
 * Adding a route here requires an explicit justification (e.g., per-request auth/session,
 * live DB query filters, or request-specific tokens).
 */
export const ALLOWED_DYNAMIC_PUBLIC_ROUTES = [
  "/alertas",
  "/alertas/baja",
  "/candidaturas",
  "/encaje",
  "/ofertas",
];

const PUBLIC_PAGE_KEY_RE = /^\/\(public\)(?:\/.*)?\/page$/;

/**
 * Discovers all non-parameterized `/(public)/` page routes from
 * `.next/server/app-paths-manifest.json`, excluding `allowedDynamic`.
 */
export function discoverStaticPublicRoutes(
  nextDir = ".next",
  allowedDynamic = ALLOWED_DYNAMIC_PUBLIC_ROUTES,
) {
  const appPathsPath = path.join(nextDir, "server", "app-paths-manifest.json");
  const appPaths = JSON.parse(fs.readFileSync(appPathsPath, "utf8"));
  const allowed = new Set(allowedDynamic);
  const routes = [];

  for (const key of Object.keys(appPaths)) {
    if (!PUBLIC_PAGE_KEY_RE.test(key)) continue;
    const route = key.replace(/^\/\(public\)/, "").replace(/\/page$/, "") || "/";
    if (route.includes("[")) continue;
    if (allowed.has(route)) continue;
    routes.push(route);
  }

  return routes.sort();
}

function htmlCandidates(appDir, route) {
  if (route === "/") {
    return [
      path.join(appDir, "index.html"),
      path.join(appDir, "(public).html"),
      path.join(appDir, "(public)", "index.html"),
    ];
  }
  const rel = route.replace(/^\/+/, "");
  return [path.join(appDir, `${rel}.html`), path.join(appDir, "(public)", `${rel}.html`)];
}

/**
 * Checks `.next/prerender-manifest.json` and `.next/server/app/` to ensure every static
 * `/(public)/` route (auto-discovered from `app-paths-manifest.json` when `routes` is omitted)
 * was statically prerendered and emitted an `.html` artifact.
 * Returns a list of error messages (empty when all routes pass).
 */
export function verifyStaticRoutes(nextDir = ".next", routes) {
  const errors = [];
  const manifestPath = path.join(nextDir, "prerender-manifest.json");
  if (!fs.existsSync(manifestPath)) {
    return [`missing ${manifestPath}: run \`next build\` first`];
  }

  let targetRoutes = routes;
  if (targetRoutes === undefined) {
    const appPathsPath = path.join(nextDir, "server", "app-paths-manifest.json");
    if (!fs.existsSync(appPathsPath)) {
      return [`missing ${appPathsPath}: run \`next build\` first`];
    }
    targetRoutes = discoverStaticPublicRoutes(nextDir);
    if (targetRoutes.length === 0) {
      return [`no static /(public)/ routes discovered in ${appPathsPath}`];
    }
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const prerendered = manifest.routes ?? {};
  const appDir = path.join(nextDir, "server", "app");

  for (const route of targetRoutes) {
    if (!Object.hasOwn(prerendered, route)) {
      errors.push(
        `${route}: missing from prerender-manifest.json (reverted to dynamic rendering; fix or justify in ALLOWED_DYNAMIC_PUBLIC_ROUTES)`,
      );
      continue;
    }

    const candidates = htmlCandidates(appDir, route);
    if (!candidates.some((file) => fs.existsSync(file))) {
      errors.push(`${route}: static HTML artifact missing (checked ${candidates.join(" and ")})`);
    }
  }

  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const nextDir = process.argv[2] ?? ".next";
  const errors = verifyStaticRoutes(nextDir);
  if (errors.length > 0) {
    for (const err of errors) console.error(`::error::${err}`);
    process.exit(1);
  }
  const verified = discoverStaticPublicRoutes(nextDir);
  console.log(
    `OK: all ${verified.length} static public routes prerendered (${ALLOWED_DYNAMIC_PUBLIC_ROUTES.length} allowlisted dynamic: ${ALLOWED_DYNAMIC_PUBLIC_ROUTES.join(", ")}).`,
  );
}
