import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SMOKE_SPECS } from "./e2e-smoke.mjs";

export const EXCLUDED_SPECS = new Set([...SMOKE_SPECS, "e2e/a11y-signed-in.spec.ts"]);
export const VALID_SPEC_RE = /^e2e\/[A-Za-z0-9._-]+\.spec\.ts$/;

const DEV_SERVER_RE = /\b(?:localhost|127\.0\.0\.1):3100\b|\bDEV_URL\b/;
const FIXTURE_SERVER_RE =
  /\b(?:localhost|127\.0\.0\.1):(?:3250|3259)\b|\b(?:FIXTURE_URL|VISUAL_FIXTURE_URL|MOCK_POSTGREST)\b/;

const PLAYWRIGHT_VALUE_FLAGS = new Set([
  "-c",
  "--config",
  "-g",
  "--grep",
  "--grep-invert",
  "-j",
  "--workers",
  "--project",
  "--reporter",
  "--retries",
  "--timeout",
  "--repeat-each",
  "--shard",
  "--output",
  "--max-failures",
  "--trace",
  "--browser",
]);

/**
 * Normalize a spec path to POSIX format without leading `./`.
 * @param {string} raw
 * @returns {string}
 */
export function normalizeSpecPath(raw) {
  return raw.trim().replaceAll("\\", "/").replace(/^\.\//, "");
}

/**
 * Parse CLI arguments and the CHANGED_E2E_SPECS environment variable into spec candidates,
 * extra Playwright CLI flags, and whether `--dry-run` was requested.
 * @param {string[]} [rawArgs]
 * @param {string} [envSpecs]
 * @returns {{ specCandidates: string[], extraArgs: string[], dryRun: boolean }}
 */
export function parseChangedSpecInputs(rawArgs = [], envSpecs = "") {
  const specCandidates = [];
  const extraArgs = [];
  let dryRun = false;
  let passthroughOnly = false;
  let expectFlagValue = false;

  for (const arg of rawArgs) {
    if (passthroughOnly) {
      extraArgs.push(arg);
      continue;
    }
    if (expectFlagValue) {
      extraArgs.push(arg);
      expectFlagValue = false;
      continue;
    }
    if (arg === "--") {
      passthroughOnly = true;
      continue;
    }
    if (arg === "--dry-run") {
      dryRun = true;
      continue;
    }
    if (arg.startsWith("-")) {
      extraArgs.push(arg);
      if (!arg.includes("=") && PLAYWRIGHT_VALUE_FLAGS.has(arg)) {
        expectFlagValue = true;
      }
      continue;
    }
    specCandidates.push(arg);
  }

  if (envSpecs) {
    for (const token of envSpecs.split(/\s+/)) {
      if (token) {
        specCandidates.push(token);
      }
    }
  }

  return { specCandidates, extraArgs, dryRun };
}

/**
 * Validate, deduplicate, and filter changed spec paths:
 * - must match `e2e/<safe-name>.spec.ts`
 * - excludes SMOKE_SPECS (already run by `e2e:smoke`) and `e2e/a11y-signed-in.spec.ts` (`supabase-rls`)
 * - excludes specs that do not exist on disk (e.g., deleted files)
 * @param {string[]} candidates
 * @param {{ cwd?: string }} [options]
 * @returns {string[]}
 */
export function filterChangedSpecs(candidates, { cwd = process.cwd() } = {}) {
  const seen = new Set();
  const filtered = [];

  for (const raw of candidates) {
    const spec = normalizeSpecPath(raw);
    if (!spec || seen.has(spec)) {
      continue;
    }
    if (!VALID_SPEC_RE.test(spec)) {
      continue;
    }
    if (EXCLUDED_SPECS.has(spec)) {
      continue;
    }
    if (!fs.existsSync(path.resolve(cwd, spec))) {
      continue;
    }
    seen.add(spec);
    filtered.push(spec);
  }

  return filtered.sort();
}

/**
 * Inspect changed spec contents to determine whether optional Playwright servers are required.
 * @param {string[]} specs
 * @param {{ cwd?: string }} [options]
 * @returns {{ includeDevServer: boolean, includeFixtureServer: boolean }}
 */
export function detectServerRequirements(specs, { cwd = process.cwd() } = {}) {
  let includeDevServer = false;
  let includeFixtureServer = false;

  for (const spec of specs) {
    const content = fs.readFileSync(path.resolve(cwd, spec), "utf8");
    if (!includeDevServer && DEV_SERVER_RE.test(content)) {
      includeDevServer = true;
    }
    if (!includeFixtureServer && FIXTURE_SERVER_RE.test(content)) {
      includeFixtureServer = true;
    }
    if (includeDevServer && includeFixtureServer) {
      break;
    }
  }

  return { includeDevServer, includeFixtureServer };
}

/**
 * Build the Playwright invocation plan (filtered specs, CLI args, and environment variables).
 * @param {string[]} candidates
 * @param {string[]} [extraArgs]
 * @param {{ cwd?: string, env?: NodeJS.ProcessEnv }} [options]
 */
export function buildPlaywrightPlan(
  candidates,
  extraArgs = [],
  { cwd = process.cwd(), env = process.env } = {},
) {
  const specs = filterChangedSpecs(candidates, { cwd });
  if (specs.length === 0) {
    return {
      specs: [],
      includeDevServer: false,
      includeFixtureServer: false,
      args: [],
      env: {},
    };
  }

  const { includeDevServer, includeFixtureServer } = detectServerRequirements(specs, { cwd });
  const childEnv = { ...env };
  delete childEnv.E2E_SMOKE;
  childEnv.E2E_INCLUDE_MOBILE = "1";
  childEnv.E2E_INCLUDE_DEV = includeDevServer ? "1" : "0";
  childEnv.E2E_INCLUDE_FIXTURE = includeFixtureServer ? "1" : "0";

  return {
    specs,
    includeDevServer,
    includeFixtureServer,
    args: ["test", ...specs, ...extraArgs],
    env: childEnv,
  };
}

function runCli() {
  const { specCandidates, extraArgs, dryRun } = parseChangedSpecInputs(
    process.argv.slice(2),
    process.env.CHANGED_E2E_SPECS ?? "",
  );
  const plan = buildPlaywrightPlan(specCandidates, extraArgs);

  if (plan.specs.length === 0) {
    console.log("No non-smoke changed E2E specs to run.");
    process.exit(0);
  }

  console.log(
    `Running ${plan.specs.length} changed E2E spec(s) on desktop + mobile-375 ` +
      `(dev :3100: ${plan.includeDevServer ? "on" : "off"}, ` +
      `fixture :3250: ${plan.includeFixtureServer ? "on" : "off"}): ${plan.specs.join(", ")}`,
  );

  if (dryRun) {
    process.exit(0);
  }

  const require = createRequire(import.meta.url);
  const playwrightCli = require.resolve("@playwright/test/cli");

  const result = spawnSync(process.execPath, [playwrightCli, ...plan.args], {
    stdio: "inherit",
    env: plan.env,
  });

  if (result.error) {
    console.error(result.error);
    process.exit(1);
  }

  process.exit(result.status ?? 1);
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  runCli();
}
