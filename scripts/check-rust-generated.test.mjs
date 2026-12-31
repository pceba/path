import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT_PATH = path.join(REPO_ROOT, "scripts/check-rust-generated.mjs");

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" });
}

function writeFile(repoDir, relPath, content) {
  const absPath = path.join(repoDir, relPath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

function createTempRepo(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "path-check-rust-generated-"));
  t.after(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  git(dir, ["init", "-b", "main"]);
  git(dir, ["config", "user.name", "Test User"]);
  git(dir, ["config", "user.email", "test@example.com"]);
  git(dir, ["config", "core.autocrlf", "false"]);

  writeFile(dir, "src/lib/generated/Types.ts", "export type Role = 'junior';\n");
  writeFile(dir, "src/other.ts", "export const ok = true;\n");
  git(dir, ["add", "."]);
  git(dir, ["commit", "-m", "initial"]);

  return dir;
}

function runCheck(cwd) {
  return spawnSync(process.execPath, [SCRIPT_PATH], {
    cwd,
    encoding: "utf8",
  });
}

test("passes when src/lib/generated is clean", (t) => {
  const repo = createTempRepo(t);

  const result = runCheck(repo);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Generated TypeScript is up to date\./);
});

test("passes when only files outside src/lib/generated are dirty", (t) => {
  const repo = createTempRepo(t);
  writeFile(repo, "src/other.ts", "export const ok = false;\n");

  const result = runCheck(repo);
  assert.equal(result.status, 0, result.stderr);
});

test("fails and prints dirty path and diff when tracked file in src/lib/generated is modified", (t) => {
  const repo = createTempRepo(t);
  writeFile(repo, "src/lib/generated/Types.ts", "export type Role = 'senior';\n");

  const result = runCheck(repo);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /src\/lib\/generated is stale/);
  assert.match(result.stderr, /M src\/lib\/generated\/Types\.ts/);
  assert.match(result.stderr, /-export type Role = 'junior';/);
  assert.match(result.stderr, /\+export type Role = 'senior';/);
});

test("fails and prints dirty path when an untracked file exists in src/lib/generated", (t) => {
  const repo = createTempRepo(t);
  writeFile(repo, "src/lib/generated/Extra.ts", "export type Extra = string;\n");

  const result = runCheck(repo);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /src\/lib\/generated is stale/);
  assert.match(result.stderr, /\?\? src\/lib\/generated\/Extra\.ts/);
});
