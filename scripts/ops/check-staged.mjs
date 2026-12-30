#!/usr/bin/env node
/**
 * Validate staged Git index blobs with Prettier and ESLint instead of reading working-tree files.
 * Invoked by `.githooks/pre-commit`.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import * as prettier from "prettier";

const MAX_BUFFER = 50 * 1024 * 1024;
const REGULAR_FILE_MODES = new Set(["100644", "100755"]);
export const LINT_EXT_RE = /\.(?:js|jsx|mjs|cjs|ts|tsx|mts|cts)$/i;

/**
 * Return staged file paths (Added, Copied, Modified, Renamed) using NUL-delimited Git output.
 * @param {string} cwd
 * @returns {string[]}
 */
export function getStagedPaths(cwd) {
  const output = execFileSync(
    "git",
    ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
    { cwd, encoding: "utf8", maxBuffer: MAX_BUFFER },
  );
  return output.split("\0").filter((entry) => entry.length > 0);
}

/**
 * Return a map of index paths to Git file modes (e.g. 100644, 100755, 120000, 160000).
 * @param {string} cwd
 * @returns {Map<string, string>}
 */
export function getIndexModes(cwd) {
  const output = execFileSync("git", ["ls-files", "-s", "-z"], {
    cwd,
    encoding: "utf8",
    maxBuffer: MAX_BUFFER,
  });
  const modes = new Map();
  for (const record of output.split("\0")) {
    if (!record) {
      continue;
    }
    const tabIndex = record.indexOf("\t");
    if (tabIndex === -1) {
      continue;
    }
    const meta = record.slice(0, tabIndex).split(" ");
    const mode = meta[0];
    const stage = meta[2];
    const filePath = record.slice(tabIndex + 1);
    if (stage === "0" || !modes.has(filePath)) {
      modes.set(filePath, mode);
    }
  }
  return modes;
}

/**
 * Read a staged file's exact blob from the Git index.
 * @param {string} filePath
 * @param {string} cwd
 * @returns {Buffer}
 */
export function readStagedBlob(filePath, cwd) {
  return execFileSync("git", ["show", `:${filePath}`], {
    cwd,
    maxBuffer: MAX_BUFFER,
  });
}

/**
 * Check all staged regular-file blobs in `cwd` with Prettier and ESLint.
 * @param {{ cwd?: string }} [options]
 * @returns {Promise<{
 *   ok: boolean,
 *   checkedFiles: string[],
 *   prettierFailures: Array<{ filePath: string, reason: string | null }>,
 *   eslintOutput: string,
 *   eslintErrorCount: number,
 *   eslintWarningCount: number,
 * }>}
 */
export async function checkStaged({ cwd = process.cwd() } = {}) {
  const repoRoot = path.resolve(cwd);
  const stagedPaths = getStagedPaths(repoRoot);
  if (stagedPaths.length === 0) {
    return {
      ok: true,
      checkedFiles: [],
      prettierFailures: [],
      eslintOutput: "",
      eslintErrorCount: 0,
      eslintWarningCount: 0,
    };
  }

  const indexModes = getIndexModes(repoRoot);
  const regularStagedPaths = stagedPaths.filter((filePath) =>
    REGULAR_FILE_MODES.has(indexModes.get(filePath)),
  );

  const prettierIgnorePath = path.join(repoRoot, ".prettierignore");
  const hasPrettierIgnore = fs.existsSync(prettierIgnorePath);

  /** @type {ESLint | null} */
  let eslint = null;
  const checkedFiles = [];
  const prettierFailures = [];
  const eslintResults = [];

  for (const filePath of regularStagedPaths) {
    const absPath = path.join(repoRoot, filePath);

    const fileInfo = await prettier.getFileInfo(absPath, {
      ...(hasPrettierIgnore ? { ignorePath: prettierIgnorePath } : {}),
      resolveConfig: true,
    });
    const shouldPrettier = !fileInfo.ignored && Boolean(fileInfo.inferredParser);

    let shouldLint = false;
    if (LINT_EXT_RE.test(filePath)) {
      if (!eslint) {
        eslint = new ESLint({ cwd: repoRoot });
      }
      shouldLint = !(await eslint.isPathIgnored(absPath));
    }

    if (!shouldPrettier && !shouldLint) {
      continue;
    }

    const buffer = readStagedBlob(filePath, repoRoot);
    if (buffer.includes(0)) {
      continue;
    }
    const content = buffer.toString("utf8");
    checkedFiles.push(filePath);

    if (shouldPrettier) {
      const config = await prettier.resolveConfig(absPath);
      try {
        const formatted = await prettier.check(content, {
          ...config,
          filepath: absPath,
        });
        if (!formatted) {
          prettierFailures.push({ filePath, reason: null });
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        prettierFailures.push({ filePath, reason: message });
      }
    }

    if (shouldLint && eslint) {
      const results = await eslint.lintText(content, { filePath: absPath });
      eslintResults.push(...results);
    }
  }

  let eslintErrorCount = 0;
  let eslintWarningCount = 0;
  for (const result of eslintResults) {
    eslintErrorCount += result.errorCount + result.fatalErrorCount;
    eslintWarningCount += result.warningCount;
  }

  let eslintOutput = "";
  if (eslint && (eslintErrorCount > 0 || eslintWarningCount > 0)) {
    const formatter = await eslint.loadFormatter("stylish");
    eslintOutput = (await formatter.format(eslintResults)).trimEnd();
  }

  return {
    ok: prettierFailures.length === 0 && eslintErrorCount === 0 && eslintWarningCount === 0,
    checkedFiles,
    prettierFailures,
    eslintOutput,
    eslintErrorCount,
    eslintWarningCount,
  };
}

async function runCli() {
  const result = await checkStaged({ cwd: process.cwd() });

  if (result.prettierFailures.length > 0) {
    for (const failure of result.prettierFailures) {
      if (failure.reason) {
        console.error(`[error] ${failure.filePath}: ${failure.reason}`);
      } else {
        console.error(`[warn] ${failure.filePath}`);
      }
    }
    console.error("");
    console.error("pre-commit: Prettier formatting check failed.");
    console.error("Run 'npm run format' and re-stage your changes.");
  }

  if (result.eslintOutput) {
    if (result.prettierFailures.length > 0) {
      console.error("");
    }
    console.error(result.eslintOutput);
  }

  if (result.eslintErrorCount > 0 || result.eslintWarningCount > 0) {
    console.error("");
    console.error("pre-commit: ESLint check failed.");
    console.error("Fix the reported issues (or run 'npm run lint') and re-stage your changes.");
  }

  if (!result.ok) {
    process.exit(1);
  }
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  runCli().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`pre-commit: check-staged failed: ${message}`);
    process.exit(1);
  });
}
