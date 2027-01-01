import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import {
  ALLOWED_DYNAMIC_PUBLIC_ROUTES,
  discoverStaticPublicRoutes,
  verifyStaticRoutes,
} from "./check-static-routes.mjs";

const SAMPLE_STATIC_PUBLIC_ROUTES = [
  "/",
  "/contribuir",
  "/eventos",
  "/preparacion/cv",
  "/preparacion/cv/revisar",
  "/semanal",
];

function toAppPathKey(route) {
  return route === "/" ? "/(public)/page" : `/(public)${route}/page`;
}

function makeTempBuild({
  appPathKeys,
  prerenderedRoutes,
  htmlRoutes = prerenderedRoutes,
  omitAppPathsManifest = false,
}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "path-static-routes-"));
  const routes = Object.fromEntries(prerenderedRoutes.map((r) => [r, { dataRoute: `${r}.rsc` }]));
  fs.writeFileSync(path.join(dir, "prerender-manifest.json"), JSON.stringify({ routes }));

  if (!omitAppPathsManifest) {
    const serverDir = path.join(dir, "server");
    fs.mkdirSync(serverDir, { recursive: true });
    const appPaths = Object.fromEntries(appPathKeys.map((key) => [key, `app${key}.js`]));
    fs.writeFileSync(path.join(serverDir, "app-paths-manifest.json"), JSON.stringify(appPaths));
  }

  for (const r of htmlRoutes) {
    const file =
      r === "/"
        ? path.join(dir, "server", "app", "(public).html")
        : path.join(dir, "server", "app", "(public)", `${r.replace(/^\/+/, "")}.html`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, "<!doctype html><html></html>");
  }

  return dir;
}

describe("discoverStaticPublicRoutes", () => {
  it("discovers non-parameterized /(public)/ pages and ignores dynamic segments, non-public routes, and allowlisted dynamic routes", () => {
    const dir = makeTempBuild({
      appPathKeys: [
        ...SAMPLE_STATIC_PUBLIC_ROUTES.map(toAppPathKey),
        ...ALLOWED_DYNAMIC_PUBLIC_ROUTES.map(toAppPathKey),
        "/(public)/industrias/[slug]/page",
        "/(public)/industrias/[slug]/[seccion]/page",
        "/(public)/empresas/[slug]/page",
        "/(public)/opengraph-image/route",
        "/(account)/cuenta/page",
        "/(admin)/admin/page",
        "/api/health/route",
      ],
      prerenderedRoutes: SAMPLE_STATIC_PUBLIC_ROUTES,
    });
    try {
      assert.deepEqual(discoverStaticPublicRoutes(dir), [...SAMPLE_STATIC_PUBLIC_ROUTES].sort());
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("verifyStaticRoutes", () => {
  it("passes when all discovered non-allowlisted /(public)/ routes are prerendered with static HTML", () => {
    const dir = makeTempBuild({
      appPathKeys: [
        ...SAMPLE_STATIC_PUBLIC_ROUTES.map(toAppPathKey),
        ...ALLOWED_DYNAMIC_PUBLIC_ROUTES.map(toAppPathKey),
        "/(public)/empresas/[slug]/page",
      ],
      prerenderedRoutes: SAMPLE_STATIC_PUBLIC_ROUTES,
    });
    try {
      assert.deepEqual(verifyStaticRoutes(dir), []);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("allows the five verified dynamic public routes to omit prerender entries", () => {
    assert.deepEqual([...ALLOWED_DYNAMIC_PUBLIC_ROUTES].sort(), [
      "/alertas",
      "/alertas/baja",
      "/candidaturas",
      "/encaje",
      "/ofertas",
    ]);

    const dir = makeTempBuild({
      appPathKeys: [
        ...SAMPLE_STATIC_PUBLIC_ROUTES.map(toAppPathKey),
        ...ALLOWED_DYNAMIC_PUBLIC_ROUTES.map(toAppPathKey),
      ],
      prerenderedRoutes: SAMPLE_STATIC_PUBLIC_ROUTES,
    });
    try {
      assert.deepEqual(verifyStaticRoutes(dir), []);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("fails if an unlisted /(public)/ route is missing from prerender-manifest.json", () => {
    const dir = makeTempBuild({
      appPathKeys: [
        ...SAMPLE_STATIC_PUBLIC_ROUTES.map(toAppPathKey),
        "/(public)/preparacion/nueva-guia/page",
      ],
      prerenderedRoutes: SAMPLE_STATIC_PUBLIC_ROUTES.filter((r) => r !== "/preparacion/cv"),
    });
    try {
      const errors = verifyStaticRoutes(dir);
      assert.equal(errors.length, 2);
      assert.match(errors[0], /\/preparacion\/cv.*prerender-manifest\.json/);
      assert.match(errors[1], /\/preparacion\/nueva-guia.*prerender-manifest\.json/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("fails if a prerendered route is missing its static HTML artifact", () => {
    const dir = makeTempBuild({
      appPathKeys: SAMPLE_STATIC_PUBLIC_ROUTES.map(toAppPathKey),
      prerenderedRoutes: SAMPLE_STATIC_PUBLIC_ROUTES,
      htmlRoutes: SAMPLE_STATIC_PUBLIC_ROUTES.filter((r) => r !== "/contribuir"),
    });
    try {
      const errors = verifyStaticRoutes(dir);
      assert.equal(errors.length, 1);
      assert.match(errors[0], /\/contribuir.*static HTML artifact missing/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("fails when app-paths-manifest.json is missing", () => {
    const dir = makeTempBuild({
      appPathKeys: [],
      prerenderedRoutes: SAMPLE_STATIC_PUBLIC_ROUTES,
      omitAppPathsManifest: true,
    });
    try {
      const errors = verifyStaticRoutes(dir);
      assert.equal(errors.length, 1);
      assert.match(errors[0], /missing .*app-paths-manifest\.json/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
