// Build regression gate: verifies that all migrated public pages stay statically
// prerendered in `.next/prerender-manifest.json` and emit `.html` files under `.next/server/app/`.
//
// Usage: node scripts/check-static-routes.mjs [nextDir]

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const STATIC_PUBLIC_ROUTES = [
  "/preparacion/cv/revisar",
  "/preparacion/practica-ia",
  "/semanal",
  "/recursos",
  "/preparacion/preguntas",
  "/eventos",
  "/alertas",
];

/**
 * Checks `.next/prerender-manifest.json` and `.next/server/app/` to ensure every route in
 * `routes` was statically prerendered and emitted an `.html` artifact.
 * Returns a list of error messages (empty when all routes pass).
 */
export function verifyStaticRoutes(nextDir = ".next", routes = STATIC_PUBLIC_ROUTES) {
  const errors = [];
  const manifestPath = path.join(nextDir, "prerender-manifest.json");
  if (!fs.existsSync(manifestPath)) {
    return [`missing ${manifestPath}: run \`next build\` first`];
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const prerendered = manifest.routes ?? {};
  const appDir = path.join(nextDir, "server", "app");

  for (const route of routes) {
    if (!Object.hasOwn(prerendered, route)) {
      errors.push(`${route}: missing from prerender-manifest.json (reverted to dynamic rendering)`);
      continue;
    }

    const rel = route.replace(/^\/+/, "");
    const candidates = [
      path.join(appDir, `${rel}.html`),
      path.join(appDir, "(public)", `${rel}.html`),
    ];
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
  console.log(
    `OK: all ${STATIC_PUBLIC_ROUTES.length} public routes statically prerendered (${STATIC_PUBLIC_ROUTES.join(", ")}).`,
  );
}
