import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  buildPlaywrightPlan,
  detectServerRequirements,
  filterChangedSpecs,
  parseChangedSpecInputs,
} from "./e2e-changed.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT_PATH = path.join(REPO_ROOT, "scripts/e2e-changed.mjs");

function createTempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "path-e2e-changed-"));
  t.after(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });
  return dir;
}

function writeSpec(rootDir, relPath, content) {
  const absPath = path.join(rootDir, relPath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

function runCli(args = [], env = {}) {
  return spawnSync(process.execPath, [SCRIPT_PATH, ...args], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    env: { ...process.env, CHANGED_E2E_SPECS: "", ...env },
  });
}

test("filterChangedSpecs excludes smoke specs, a11y-signed-in, missing files, and invalid paths", (t) => {
  const dir = createTempDir(t);
  writeSpec(dir, "e2e/home.spec.ts", 'test("smoke", async () => {});\n');
  writeSpec(dir, "e2e/plumbing.spec.ts", 'test("smoke", async () => {});\n');
  writeSpec(dir, "e2e/security.spec.ts", 'test("smoke", async () => {});\n');
  writeSpec(dir, "e2e/a11y-signed-in.spec.ts", 'test("signed in", async () => {});\n');
  writeSpec(dir, "e2e/cv-guide.spec.ts", 'test("cv guide", async () => {});\n');
  writeSpec(dir, "e2e/practica-v2.spec.ts", 'test("practica", async () => {});\n');
  writeSpec(dir, "src/app/page.tsx", "export default function Page() {}\n");

  const result = filterChangedSpecs(
    [
      "e2e/home.spec.ts",
      "e2e/plumbing.spec.ts",
      "e2e/security.spec.ts",
      "e2e/a11y-signed-in.spec.ts",
      "e2e/deleted.spec.ts",
      "src/app/page.tsx",
      "../escape.spec.ts",
      "e2e/bad;name.spec.ts",
      "./e2e/practica-v2.spec.ts",
      "e2e\\cv-guide.spec.ts",
      "e2e/cv-guide.spec.ts",
    ],
    { cwd: dir },
  );

  assert.deepEqual(result, ["e2e/cv-guide.spec.ts", "e2e/practica-v2.spec.ts"]);
});

test("detectServerRequirements detects :3000-only, :3100 dev, :3250/:3259 fixture, and combined specs", (t) => {
  const dir = createTempDir(t);
  writeSpec(dir, "e2e/base-only.spec.ts", 'await page.goto("/guias");\n');
  writeSpec(
    dir,
    "e2e/dev-only.spec.ts",
    'const DEV_URL = process.env.DEV_URL ?? "http://localhost:3100";\n',
  );
  writeSpec(dir, "e2e/fixture-only.spec.ts", 'test.use({ baseURL: "http://localhost:3250" });\n');
  writeSpec(dir, "e2e/postgrest-only.spec.ts", 'const MOCK_POSTGREST = "http://127.0.0.1:3259";\n');

  assert.deepEqual(detectServerRequirements(["e2e/base-only.spec.ts"], { cwd: dir }), {
    includeDevServer: false,
    includeFixtureServer: false,
  });
  assert.deepEqual(detectServerRequirements(["e2e/dev-only.spec.ts"], { cwd: dir }), {
    includeDevServer: true,
    includeFixtureServer: false,
  });
  assert.deepEqual(detectServerRequirements(["e2e/fixture-only.spec.ts"], { cwd: dir }), {
    includeDevServer: false,
    includeFixtureServer: true,
  });
  assert.deepEqual(detectServerRequirements(["e2e/postgrest-only.spec.ts"], { cwd: dir }), {
    includeDevServer: false,
    includeFixtureServer: true,
  });
  assert.deepEqual(
    detectServerRequirements(["e2e/dev-only.spec.ts", "e2e/fixture-only.spec.ts"], { cwd: dir }),
    {
      includeDevServer: true,
      includeFixtureServer: true,
    },
  );
});

test("buildPlaywrightPlan sets selective env flags, clears E2E_SMOKE, and forwards extra args", (t) => {
  const dir = createTempDir(t);
  writeSpec(dir, "e2e/cv-guide.spec.ts", 'await page.goto("/guias/cv");\n');

  const plan = buildPlaywrightPlan(["e2e/cv-guide.spec.ts"], ["--workers=2"], {
    cwd: dir,
    env: { PATH: "/usr/bin", E2E_SMOKE: "1" },
  });

  assert.deepEqual(plan.specs, ["e2e/cv-guide.spec.ts"]);
  assert.deepEqual(plan.args, ["test", "e2e/cv-guide.spec.ts", "--workers=2"]);
  assert.equal(plan.env.E2E_SMOKE, undefined);
  assert.equal(plan.env.E2E_INCLUDE_MOBILE, "1");
  assert.equal(plan.env.E2E_INCLUDE_DEV, "0");
  assert.equal(plan.env.E2E_INCLUDE_FIXTURE, "0");
});

test("parseChangedSpecInputs separates specs, Playwright flags with values, --dry-run, and env specs", () => {
  const parsed = parseChangedSpecInputs(
    ["e2e/cv-guide.spec.ts", "--project", "mobile-375", "--workers=1", "--dry-run"],
    "e2e/practica-v2.spec.ts\ne2e/encaje.spec.ts",
  );

  assert.deepEqual(parsed.specCandidates, [
    "e2e/cv-guide.spec.ts",
    "e2e/practica-v2.spec.ts",
    "e2e/encaje.spec.ts",
  ]);
  assert.deepEqual(parsed.extraArgs, ["--project", "mobile-375", "--workers=1"]);
  assert.equal(parsed.dryRun, true);
});

test("CLI exits 0 when given empty input, smoke specs, deleted specs, or a11y-signed-in.spec.ts", () => {
  for (const [args, env] of [
    [[], {}],
    [["e2e/home.spec.ts", "e2e/plumbing.spec.ts", "e2e/security.spec.ts"], {}],
    [["e2e/a11y-signed-in.spec.ts"], {}],
    [["e2e/does-not-exist.spec.ts"], {}],
    [[], { CHANGED_E2E_SPECS: "e2e/a11y-signed-in.spec.ts e2e/home.spec.ts" }],
  ]) {
    const result = runCli(args, env);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /No non-smoke changed E2E specs to run\./);
  }
});

test("CLI --dry-run detects real repo specs accurately", () => {
  const baseOnly = runCli(["--dry-run", "e2e/cv-guide.spec.ts", "e2e/practica-v2.spec.ts"]);
  assert.equal(baseOnly.status, 0, baseOnly.stderr);
  assert.match(baseOnly.stdout, /dev :3100: off, fixture :3250: off/);
  assert.match(baseOnly.stdout, /e2e\/cv-guide\.spec\.ts, e2e\/practica-v2\.spec\.ts/);

  const devSpec = runCli(["--dry-run"], { CHANGED_E2E_SPECS: "e2e/encaje.spec.ts" });
  assert.equal(devSpec.status, 0, devSpec.stderr);
  assert.match(devSpec.stdout, /dev :3100: on, fixture :3250: off/);

  const fixtureSpec = runCli(["--dry-run"], { CHANGED_E2E_SPECS: "e2e/data-path.spec.ts" });
  assert.equal(fixtureSpec.status, 0, fixtureSpec.stderr);
  assert.match(fixtureSpec.stdout, /dev :3100: off, fixture :3250: on/);
});
