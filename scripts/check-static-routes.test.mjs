import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { STATIC_PUBLIC_ROUTES, verifyStaticRoutes } from "./check-static-routes.mjs";

function makeTempBuild(routesToInclude, htmlRoutes = routesToInclude) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "path-static-routes-"));
  const routes = Object.fromEntries(routesToInclude.map((r) => [r, { dataRoute: `${r}.rsc` }]));
  fs.writeFileSync(path.join(dir, "prerender-manifest.json"), JSON.stringify({ routes }));
  for (const r of htmlRoutes) {
    const file = path.join(dir, "server", "app", "(public)", `${r.replace(/^\/+/, "")}.html`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, "<!doctype html><html></html>");
  }
  return dir;
}

describe("verifyStaticRoutes", () => {
  it("passes when all seven target routes including /alertas are in prerender-manifest.json with static HTML", () => {
    assert.ok(STATIC_PUBLIC_ROUTES.includes("/alertas"));
    const dir = makeTempBuild(STATIC_PUBLIC_ROUTES);
    try {
      assert.deepEqual(verifyStaticRoutes(dir), []);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("fails if /alertas or any other route is missing from prerender-manifest.json", () => {
    for (const missing of ["/eventos", "/alertas"]) {
      const dir = makeTempBuild(STATIC_PUBLIC_ROUTES.filter((r) => r !== missing));
      try {
        const errors = verifyStaticRoutes(dir);
        assert.equal(errors.length, 1);
        assert.match(errors[0], new RegExp(`${missing}.*prerender-manifest\\.json`));
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  });

  it("fails if a prerendered route is missing its static HTML artifact", () => {
    const dir = makeTempBuild(
      STATIC_PUBLIC_ROUTES,
      STATIC_PUBLIC_ROUTES.filter((r) => r !== "/semanal"),
    );
    try {
      const errors = verifyStaticRoutes(dir);
      assert.equal(errors.length, 1);
      assert.match(errors[0], /\/semanal.*static HTML artifact missing/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
