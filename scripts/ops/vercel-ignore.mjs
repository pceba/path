#!/usr/bin/env node
/**
 * Vercel `ignoreCommand` helper:
 * - Exits `0` to skip the Vercel build when running in a non-production Vercel
 *   environment (`VERCEL_ENV` set and !== `"production"`), on a non-`main`
 *   branch (`VERCEL_GIT_COMMIT_REF` set and !== `"main"`), or when only non-web
 *   files changed.
 * - Exits `1` to proceed with the Vercel build on `main` when any web file
 *   changed or when git history cannot reliably determine the base commit
 *   (fail-open).
 *
 * Uses only Node built-in modules so it runs cleanly in Vercel's build container
 * before `npm install`.
 */

import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BUFFER = 50 * 1024 * 1024;
const ZERO_SHA_RE = /^0+$/;

/**
 * Directory prefixes whose changes never affect the deployed Next.js web app.
 * Aligned with `.github/workflows/ci.yml` (`docs/*`, `notes/*`) plus workflow-only
 * (`.github/*`) and Rust-only (`crates/*`, `.cargo/*`) paths. Changes to committed
 * WASM (`src/lib/wasm/*`), generated bindings (`src/lib/generated/*`), or engine
 * config (`config/*`) are intentionally NOT ignored and always trigger a build.
 */
export const IGNORED_PREFIXES = ["docs/", "notes/", ".github/", "crates/", ".cargo/"];

/** Exact repo-root files whose changes never affect the deployed Next.js web app. */
export const IGNORED_EXACT_PATHS = new Set([
  "README.md",
  "PROGRESS.md",
  "AGENTS.md",
  "LICENSE",
  "Cargo.toml",
  "Cargo.lock",
  "deny.toml",
  "rust-toolchain.toml",
]);

/**
 * Return `true` when `filePath` is a non-web path that does not require a Vercel build.
 * @param {string} filePath
 * @returns {boolean}
 */
export function isIgnoredPath(filePath) {
  if (IGNORED_EXACT_PATHS.has(filePath)) {
    return true;
  }
  return IGNORED_PREFIXES.some((prefix) => filePath.startsWith(prefix));
}

/**
 * Return `{ shouldBuild, triggerFiles }` for a list of changed file paths.
 * @param {string[]} changedFiles
 * @returns {{ shouldBuild: boolean, triggerFiles: string[] }}
 */
export function shouldBuildFromFiles(changedFiles) {
  const triggerFiles = changedFiles.filter((filePath) => !isIgnoredPath(filePath));
  return {
    shouldBuild: triggerFiles.length > 0,
    triggerFiles,
  };
}

/**
 * Check whether `rev` resolves to an existing commit in `cwd`.
 * @param {string} rev
 * @param {string} cwd
 * @returns {boolean}
 */
function commitExists(rev, cwd) {
  try {
    execFileSync("git", ["cat-file", "-e", `${rev}^{commit}`], {
      cwd,
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Evaluate whether Vercel should build (`exitCode: 1`) or skip (`exitCode: 0`).
 * @param {{ cwd?: string, env?: NodeJS.ProcessEnv }} [options]
 * @returns {{ exitCode: 0 | 1, reason: string, base: string | null, changedFiles: string[], triggerFiles: string[] }}
 */
export function evaluateVercelIgnore({ cwd = process.cwd(), env = process.env } = {}) {
  const vercelEnv = (env.VERCEL_ENV ?? "").trim();
  if (vercelEnv && vercelEnv !== "production") {
    return {
      exitCode: 0,
      reason: `Non-production Vercel environment (${vercelEnv}); skipping Vercel build.`,
      base: null,
      changedFiles: [],
      triggerFiles: [],
    };
  }

  const commitRef = (env.VERCEL_GIT_COMMIT_REF ?? "").trim();
  if (commitRef && commitRef !== "main") {
    return {
      exitCode: 0,
      reason: `Non-main branch (${commitRef}); skipping Vercel build.`,
      base: null,
      changedFiles: [],
      triggerFiles: [],
    };
  }

  const previousSha = (env.VERCEL_GIT_PREVIOUS_SHA ?? "").trim();
  const isVercel = Boolean(env.VERCEL);

  let base;
  if (previousSha) {
    if (ZERO_SHA_RE.test(previousSha)) {
      return {
        exitCode: 1,
        reason: "VERCEL_GIT_PREVIOUS_SHA is all zeros (initial deployment); proceeding with build.",
        base: null,
        changedFiles: [],
        triggerFiles: [],
      };
    }
    base = previousSha;
  } else if (isVercel) {
    return {
      exitCode: 1,
      reason: "VERCEL_GIT_PREVIOUS_SHA is empty on Vercel; proceeding with build.",
      base: null,
      changedFiles: [],
      triggerFiles: [],
    };
  } else {
    base = "HEAD^";
  }

  if (!commitExists(base, cwd) || !commitExists("HEAD", cwd)) {
    return {
      exitCode: 1,
      reason: `Base commit (${base}) or HEAD is unavailable in git history; proceeding with build.`,
      base,
      changedFiles: [],
      triggerFiles: [],
    };
  }

  let output;
  try {
    output = execFileSync("git", ["diff", "--name-only", "-z", base, "HEAD"], {
      cwd,
      encoding: "utf8",
      maxBuffer: MAX_BUFFER,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      exitCode: 1,
      reason: `Failed to compute git diff from ${base} to HEAD (${message}); proceeding with build.`,
      base,
      changedFiles: [],
      triggerFiles: [],
    };
  }

  const changedFiles = output.split("\0").filter((entry) => entry.length > 0);
  const { shouldBuild, triggerFiles } = shouldBuildFromFiles(changedFiles);

  if (shouldBuild) {
    return {
      exitCode: 1,
      reason: `Web-impacting files changed (${triggerFiles.length} of ${changedFiles.length}); proceeding with build.`,
      base,
      changedFiles,
      triggerFiles,
    };
  }

  return {
    exitCode: 0,
    reason: `Only non-web files changed (${changedFiles.length} file(s)); skipping Vercel build.`,
    base,
    changedFiles,
    triggerFiles: [],
  };
}

function runCli() {
  const result = evaluateVercelIgnore({ cwd: process.cwd(), env: process.env });
  console.log(`vercel-ignore: ${result.reason}`);
  process.exit(result.exitCode);
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  try {
    runCli();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`vercel-ignore: unexpected error (${message}); proceeding with build.`);
    process.exit(1);
  }
}
