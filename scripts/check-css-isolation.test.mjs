import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { INDUSTRY_SLUGS, verifyCssIsolation } from "./check-css-isolation.mjs";

function writeManifest(nextDir, route, cssChunks) {
  const rel = route.replace(/^\/+/, "");
  const file = path.join(
    nextDir,
    "server",
    "app",
    "(public)",
    rel,
    "page_client-reference-manifest.js",
  );
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const payload = {
    entryCSSFiles: {
      [`(public)/${rel}/page`]: cssChunks,
    },
  };
  fs.writeFileSync(
    file,
    `globalThis.__RSC_MANIFEST = globalThis.__RSC_MANIFEST || {}; globalThis.__RSC_MANIFEST[${JSON.stringify(route)}] = ${JSON.stringify(payload)};`,
  );
}

function makeTempBuild(overrides = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "path-css-isolation-"));
  const chunksDir = path.join(dir, "static", "chunks");
  fs.mkdirSync(chunksDir, { recursive: true });

  const chunkContents = {
    "static/chunks/base.css": ".abc123_article{display:block}",
    "static/chunks/firms.css": ".v4V-UW_filterBox{border:1px solid}",
    "static/chunks/consulting-visuals.css": ".fg5sla_ladder{display:flex}",
    "static/chunks/banca-visuals.css": "._9dT-ZG_flow{display:grid}._9dT-ZG_pay{margin:0}",
    "static/chunks/biglaw-visuals.css": ".czbyaa_pay{margin:0}",
    "static/chunks/message.css": ".AkJGnq_message{max-width:40rem}",
  };
  for (const [rel, css] of Object.entries(chunkContents)) {
    fs.writeFileSync(path.join(dir, rel), css);
  }

  const defaultRouteCss = {
    "/industrias/consultoria/[seccion]": [
      "static/chunks/base.css",
      "static/chunks/firms.css",
      "static/chunks/consulting-visuals.css",
      "static/chunks/message.css",
    ],
    "/industrias/banca-de-inversion/[seccion]": [
      "static/chunks/base.css",
      "static/chunks/banca-visuals.css",
      "static/chunks/message.css",
    ],
    "/industrias/big-law/[seccion]": [
      "static/chunks/base.css",
      "static/chunks/biglaw-visuals.css",
      "static/chunks/message.css",
    ],
    "/industrias/data-science/[seccion]": ["static/chunks/base.css"],
    "/industrias/inteligencia-artificial/[seccion]": ["static/chunks/base.css"],
    "/industrias/private-equity/[seccion]": ["static/chunks/base.css"],
    "/industrias/emprendimiento/[seccion]": ["static/chunks/base.css"],
    "/preparacion/guias/[guia]": ["static/chunks/base.css"],
    "/preparacion/guias/networking": ["static/chunks/base.css", "static/chunks/message.css"],
    ...overrides,
  };

  for (const [route, chunks] of Object.entries(defaultRouteCss)) {
    writeManifest(dir, route, chunks);
  }
  return dir;
}

describe("verifyCssIsolation", () => {
  it("passes when each industry and prep guide route only loads its own CSS modules", () => {
    const dir = makeTempBuild();
    try {
      assert.equal(INDUSTRY_SLUGS.length, 7);
      assert.deepEqual(verifyCssIsolation(dir), []);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("fails if consulting firms.module.css hoists into another industry route", () => {
    const dir = makeTempBuild({
      "/industrias/private-equity/[seccion]": ["static/chunks/base.css", "static/chunks/firms.css"],
    });
    try {
      const errors = verifyCssIsolation(dir);
      assert.equal(errors.length, 1);
      assert.match(errors[0], /private-equity.*firms\.module\.css/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("fails if guide-visuals.module.css hoists into an industry without custom visuals", () => {
    const dir = makeTempBuild({
      "/industrias/data-science/[seccion]": [
        "static/chunks/base.css",
        "static/chunks/consulting-visuals.css",
      ],
    });
    try {
      const errors = verifyCssIsolation(dir);
      assert.equal(errors.length, 1);
      assert.match(errors[0], /data-science.*consulting\/guide-visuals\.module\.css/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("fails if message.module.css hoists into non-networking prep guides", () => {
    const dir = makeTempBuild({
      "/preparacion/guias/[guia]": ["static/chunks/base.css", "static/chunks/message.css"],
    });
    try {
      const errors = verifyCssIsolation(dir);
      assert.equal(errors.length, 1);
      assert.match(errors[0], /\/preparacion\/guias\/\[guia\].*message\.module\.css/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("fails if the cross-industry /industrias/[slug]/[seccion] route manifest reappears", () => {
    const dir = makeTempBuild({
      "/industrias/[slug]/[seccion]": ["static/chunks/base.css"],
    });
    try {
      const errors = verifyCssIsolation(dir);
      assert.equal(errors.length, 1);
      assert.match(errors[0], /cross-industry dynamic route still exists/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
