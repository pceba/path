import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { findDisallowedDepChanges, parseDepsApproved } from "./check-deps.mjs";
import {
  extractFrontMatter,
  findOutOfBounds,
  globToRegExp,
  parseOwnedGlobs,
} from "./check-ownership.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OWNERSHIP_CLI = path.join(__dirname, "check-ownership.mjs");
const DEPS_CLI = path.join(__dirname, "check-deps.mjs");

describe("parseOwnedGlobs", () => {
  it("parses owned globs, strips inline comments, and stops at next key", () => {
    const md = [
      "---",
      "slug: demo",
      "owned:",
      "  - opencode.json",
      "  # comment inside list",
      "  - scripts/agent/**",
      '  - "docs/INDEX.md"',
      "  - AGENTS.md # only the two additions in step 6",
      "read-only:",
      "  - package.json",
      "---",
      "",
      "# Title",
    ].join("\r\n");

    assert.deepEqual(parseOwnedGlobs(md), [
      "opencode.json",
      "scripts/agent/**",
      "docs/INDEX.md",
      "AGENTS.md",
    ]);
  });

  it("supports zero-indented YAML list items and empty arrays", () => {
    const zeroIndent = ["---", "owned:", "- a.txt", "- b/*.md", "---"].join("\n");
    assert.deepEqual(parseOwnedGlobs(zeroIndent), ["a.txt", "b/*.md"]);

    const empty = ["---", "owned: []", "---"].join("\n");
    assert.deepEqual(parseOwnedGlobs(empty), []);
  });

  it("returns empty array when front matter or owned key is missing", () => {
    assert.equal(extractFrontMatter("# No front matter"), null);
    assert.deepEqual(parseOwnedGlobs("# No front matter"), []);
    assert.deepEqual(parseOwnedGlobs("---\nslug: x\n---\n"), []);
  });
});

describe("globToRegExp and findOutOfBounds", () => {
  it("matches exact paths and single * within one directory", () => {
    const exact = globToRegExp("opencode.json");
    assert.equal(exact.test("opencode.json"), true);
    assert.equal(exact.test("sub/opencode.json"), false);

    const single = globToRegExp("scripts/*.mjs");
    assert.equal(single.test("scripts/foo.mjs"), true);
    assert.equal(single.test("scripts/agent/foo.mjs"), false);
  });

  it("matches ** across zero or more directories without boundary leaks", () => {
    const trailing = globToRegExp("scripts/agent/**");
    assert.equal(trailing.test("scripts/agent/check-deps.mjs"), true);
    assert.equal(trailing.test("scripts/agent/sub/deep.mjs"), true);
    assert.equal(trailing.test("scripts/agentic/other.mjs"), false);

    const leading = globToRegExp("**/*.test.mjs");
    assert.equal(leading.test("guards.test.mjs"), true);
    assert.equal(leading.test("scripts/agent/guards.test.mjs"), true);
    assert.equal(leading.test("scripts/agent/guards.mjs"), false);

    const middle = globToRegExp("src/**/index.ts");
    assert.equal(middle.test("src/index.ts"), true);
    assert.equal(middle.test("src/lib/index.ts"), true);
    assert.equal(middle.test("src/lib/sub/index.ts"), true);
    assert.equal(middle.test("src/lib/myindex.ts"), false);
  });

  it("reports every out-of-bounds file and normalizes Windows separators", () => {
    const owned = ["opencode.json", "scripts/agent/**", "docs/briefs/*.md"];
    const changed = [
      ".\\opencode.json",
      "scripts\\agent\\guards.test.mjs",
      "docs/briefs/_template.md",
      "package.json",
      "src/app/page.tsx",
    ];

    assert.deepEqual(findOutOfBounds(changed, owned), ["package.json", "src/app/page.tsx"]);
    assert.deepEqual(findOutOfBounds(["opencode.json", "scripts/agent/new-task.ps1"], owned), []);
  });
});

describe("parseDepsApproved and findDisallowedDepChanges", () => {
  it("parses deps-approved boolean with inline comments", () => {
    assert.equal(parseDepsApproved("---\ndeps-approved: true # needed for X\n---\n"), true);
    assert.equal(parseDepsApproved("---\ndeps-approved: false\n---\n"), false);
    assert.equal(parseDepsApproved("---\nslug: x\n---\n"), false);
  });

  it("flags dependency manifests unless deps-approved is true", () => {
    const changed = [
      "src/index.ts",
      "package.json",
      "package-lock.json",
      "Cargo.toml",
      "Cargo.lock",
      "crates/engine/Cargo.toml",
    ];

    assert.deepEqual(findDisallowedDepChanges(changed, false), [
      "package.json",
      "package-lock.json",
      "Cargo.toml",
      "Cargo.lock",
      "crates/engine/Cargo.toml",
    ]);
    assert.deepEqual(findDisallowedDepChanges(changed, true), []);
    assert.deepEqual(findDisallowedDepChanges(["src/index.ts", "docs/INDEX.md"], false), []);
  });
});

describe("guard CLIs with --files", () => {
  const tmpDir = mkdtempSync(path.join(os.tmpdir(), "path-guards-"));
  const briefNoDeps = path.join(tmpDir, "brief-no-deps.md");
  const briefWithDeps = path.join(tmpDir, "brief-with-deps.md");

  writeFileSync(
    briefNoDeps,
    [
      "---",
      "slug: test",
      "deps-approved: false",
      "owned:",
      "  - scripts/agent/**",
      "  - docs/INDEX.md",
      "---",
    ].join("\n"),
  );

  writeFileSync(
    briefWithDeps,
    ["---", "slug: test-deps", "deps-approved: true", "owned:", "  - package.json", "---"].join(
      "\n",
    ),
  );

  after(() => {
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it("check-ownership.mjs exits 0 when in bounds and 1 when out of bounds", () => {
    const ok = execFileSync(
      process.execPath,
      [OWNERSHIP_CLI, briefNoDeps, "--files", "scripts/agent/check-deps.mjs,docs/INDEX.md"],
      { encoding: "utf8" },
    );
    assert.match(ok, /Ownership check passed/);

    const fail = spawnSync(
      process.execPath,
      [OWNERSHIP_CLI, briefNoDeps, "--files", "scripts/agent/check-deps.mjs,package.json"],
      { encoding: "utf8" },
    );
    assert.equal(fail.status, 1);
    assert.match(fail.stderr, /package\.json/);
  });

  it("check-deps.mjs enforces deps-approved: true", () => {
    const ok = execFileSync(
      process.execPath,
      [DEPS_CLI, briefNoDeps, "--files", "scripts/agent/check-deps.mjs"],
      { encoding: "utf8" },
    );
    assert.match(ok, /Dependency guard passed/);

    const fail = spawnSync(
      process.execPath,
      [DEPS_CLI, briefNoDeps, "--files", "docs/INDEX.md,package-lock.json"],
      { encoding: "utf8" },
    );
    assert.equal(fail.status, 1);
    assert.match(fail.stderr, /package-lock\.json/);

    const approved = execFileSync(
      process.execPath,
      [DEPS_CLI, briefWithDeps, "--files", "package.json"],
      { encoding: "utf8" },
    );
    assert.match(approved, /Dependency guard passed/);
  });
});
