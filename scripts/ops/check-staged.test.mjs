import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkStaged } from "./check-staged.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function resolveSh() {
  if (process.platform !== "win32") return "sh";
  if (!spawnSync("sh", ["-c", "exit 0"]).error) return "sh";
  try {
    const execPath = execFileSync("git", ["--exec-path"], { encoding: "utf8" }).trim();
    for (const rel of ["../../../bin/sh.exe", "../../bin/sh.exe", "../../../usr/bin/sh.exe"]) {
      const candidate = path.resolve(execPath, rel);
      if (fs.existsSync(candidate)) return candidate;
    }
  } catch {
    // Fall back to PATH lookup.
  }
  return "sh";
}

const SH_BIN = resolveSh();

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" });
}

function createTempRepo(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "path-check-staged-"));
  t.after(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  git(dir, ["init", "-b", "main"]);
  git(dir, ["config", "user.name", "Test User"]);
  git(dir, ["config", "user.email", "test@example.com"]);
  git(dir, ["config", "core.autocrlf", "false"]);

  for (const configFile of [".prettierrc.json", ".prettierignore", "eslint.config.mjs"]) {
    fs.copyFileSync(path.join(REPO_ROOT, configFile), path.join(dir, configFile));
  }
  fs.symlinkSync(
    path.join(REPO_ROOT, "node_modules"),
    path.join(dir, "node_modules"),
    process.platform === "win32" ? "junction" : "dir",
  );

  fs.mkdirSync(path.join(dir, ".githooks"), { recursive: true });
  fs.copyFileSync(
    path.join(REPO_ROOT, ".githooks/pre-commit"),
    path.join(dir, ".githooks/pre-commit"),
  );
  fs.mkdirSync(path.join(dir, "scripts/ops"), { recursive: true });
  fs.copyFileSync(
    path.join(REPO_ROOT, "scripts/ops/check-staged.mjs"),
    path.join(dir, "scripts/ops/check-staged.mjs"),
  );

  return dir;
}

function writeFile(repoDir, relPath, content) {
  const absPath = path.join(repoDir, relPath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

test("fails Prettier when staged blob is unformatted even if working tree is clean", async (t) => {
  const repo = createTempRepo(t);

  writeFile(repo, "src/sample.mjs", "export const answer=42\n");
  git(repo, ["add", "src/sample.mjs"]);

  // Fix working tree without re-staging.
  writeFile(repo, "src/sample.mjs", "export const answer = 42;\n");

  const result = await checkStaged({ cwd: repo });
  assert.equal(result.ok, false);
  assert.deepEqual(
    result.prettierFailures.map((f) => f.filePath),
    ["src/sample.mjs"],
  );
  assert.equal(result.eslintErrorCount, 0);
});

test("fails ESLint when staged blob has lint errors even if working tree is clean", async (t) => {
  const repo = createTempRepo(t);

  // Formatted for Prettier, but violates ESLint `@typescript-eslint/no-explicit-any`.
  writeFile(repo, "src/lint-error.ts", "export const value: any = 1;\n");
  git(repo, ["add", "src/lint-error.ts"]);

  // Fix working tree without re-staging.
  writeFile(repo, "src/lint-error.ts", "export const value: number = 1;\n");

  const result = await checkStaged({ cwd: repo });
  assert.equal(result.ok, false);
  assert.equal(result.prettierFailures.length, 0);
  assert.ok(result.eslintErrorCount > 0);
  assert.match(result.eslintOutput, /@typescript-eslint\/no-explicit-any/);
});

test("fails ESLint when staged blob has lint warnings (zero-warning policy) even if working tree is clean", async (t) => {
  const repo = createTempRepo(t);

  // Formatted for Prettier, triggers a warning-level rule (`@typescript-eslint/no-unused-vars`).
  writeFile(repo, "src/lint-warning.ts", "const unused = 1;\nexport const value = 2;\n");
  git(repo, ["add", "src/lint-warning.ts"]);

  // Fix working tree without re-staging.
  writeFile(repo, "src/lint-warning.ts", "export const value = 2;\n");

  const result = await checkStaged({ cwd: repo });
  assert.equal(result.ok, false);
  assert.equal(result.prettierFailures.length, 0);
  assert.equal(result.eslintErrorCount, 0);
  assert.ok(result.eslintWarningCount > 0);
  assert.match(result.eslintOutput, /@typescript-eslint\/no-unused-vars/);

  const hookRun = spawnSync(SH_BIN, [".githooks/pre-commit"], {
    cwd: repo,
    encoding: "utf8",
  });
  assert.equal(hookRun.status, 1);
  assert.match(hookRun.stderr, /pre-commit: ESLint check failed\./);
});

test("passes when staged blob is clean even if working tree has unstaged dirty edits", async (t) => {
  const repo = createTempRepo(t);

  writeFile(repo, "src/partial.ts", "export const value: number = 1;\n");
  git(repo, ["add", "src/partial.ts"]);

  // Introduce both formatting and ESLint errors in the working tree only.
  writeFile(repo, "src/partial.ts", "export const value:any=1\n");

  const result = await checkStaged({ cwd: repo });
  assert.equal(result.ok, true);
  assert.equal(result.prettierFailures.length, 0);
  assert.equal(result.eslintErrorCount, 0);
  assert.deepEqual(result.checkedFiles, ["src/partial.ts"]);
});

test("honors .prettierignore and eslint.config.mjs ignore rules without warnings", async (t) => {
  const repo = createTempRepo(t);

  // Ignored by both .prettierignore and eslint.config.mjs.
  writeFile(repo, "src/lib/wasm/generated.ts", "export const bad:any=1\n");
  // Ignored by .prettierignore.
  writeFile(repo, "config/example.json", '{"a":1,"b":2}');
  git(repo, ["add", "src/lib/wasm/generated.ts", "config/example.json"]);

  const result = await checkStaged({ cwd: repo });
  assert.equal(result.ok, true);
  assert.deepEqual(result.checkedFiles, []);
  assert.equal(result.prettierFailures.length, 0);
  assert.equal(result.eslintErrorCount, 0);
  assert.equal(result.eslintWarningCount, 0);
});

test("skips deleted and binary/unknown files and handles filenames with spaces", async (t) => {
  const repo = createTempRepo(t);

  writeFile(repo, "src/to-delete.mjs", "export const gone = true;\n");
  git(repo, ["add", "src/to-delete.mjs"]);
  git(repo, ["commit", "-m", "initial"]);

  git(repo, ["rm", "src/to-delete.mjs"]);
  writeFile(repo, "assets/blob.bin", Buffer.from([0x00, 0x01, 0x02, 0xff]));
  writeFile(repo, "src/my spaced file.mjs", "export const spaced = true;\n");
  git(repo, ["add", "assets/blob.bin", "src/my spaced file.mjs"]);

  const result = await checkStaged({ cwd: repo });
  assert.equal(result.ok, true);
  assert.deepEqual(result.checkedFiles, ["src/my spaced file.mjs"]);
});

test(".githooks/pre-commit rejects staged-dirty/working-tree-clean and accepts staged-clean/working-tree-dirty", (t) => {
  const repo = createTempRepo(t);

  // Case 1: staged dirty, working tree fixed -> hook must fail.
  writeFile(repo, "src/hook-check.mjs", "export const x=1\n");
  git(repo, ["add", "src/hook-check.mjs"]);
  writeFile(repo, "src/hook-check.mjs", "export const x = 1;\n");

  const failedRun = spawnSync(SH_BIN, [".githooks/pre-commit"], {
    cwd: repo,
    encoding: "utf8",
  });
  assert.equal(failedRun.status, 1);
  assert.match(failedRun.stderr, /pre-commit: Prettier formatting check failed\./);

  // Case 2: re-stage clean file, then dirty working tree -> hook must pass.
  git(repo, ["add", "src/hook-check.mjs"]);
  writeFile(repo, "src/hook-check.mjs", "const x=1;x=2\n");

  const passedRun = spawnSync(SH_BIN, [".githooks/pre-commit"], {
    cwd: repo,
    encoding: "utf8",
  });
  assert.equal(passedRun.status, 0, passedRun.stderr);
});
