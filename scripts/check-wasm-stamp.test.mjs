import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT_PATH = path.join(REPO_ROOT, "scripts/check-wasm-stamp.mjs");

const REQUIRED_ARTIFACTS = [
  "src/lib/wasm/cw_match_wasm.js",
  "src/lib/wasm/cw_match_wasm.d.ts",
  "src/lib/wasm/cw_match_wasm_bg.wasm",
  "src/lib/wasm/cw_cv_wasm.js",
  "src/lib/wasm/cw_cv_wasm.d.ts",
  "src/lib/wasm/cw_cv_wasm_bg.wasm",
  "src/lib/wasm/cw_pdf_wasm.js",
  "src/lib/wasm/cw_pdf_wasm.d.ts",
  "src/lib/wasm/cw_pdf_wasm_bg.wasm",
];

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8" });
}

function writeFile(repoDir, relPath, content) {
  const absPath = path.join(repoDir, relPath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

function computeExpectedHash(repoDir) {
  const script = fs.readFileSync(path.join(repoDir, "crates/cw-wasm/inputs-hash.sh"), "utf8");
  const command = script
    .slice(script.indexOf("git ls-files -s --"))
    .split("|")[0]
    .replace(/\\\r?\n/g, " ");
  const paths = command.replace("git ls-files -s --", "").trim().split(/\s+/);

  const listing = git(repoDir, ["ls-files", "-s", "--", ...paths])
    .split("\n")
    .filter(
      (l) =>
        l !== "" &&
        !l.includes("/tests/") &&
        !l.includes("inputs-hash.sh") &&
        !l.includes("build.sh"),
    )
    .map((l) => `${l}\n`)
    .join("");

  return createHash("sha256").update(listing).digest("hex");
}

function createTempRepo(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "path-check-wasm-stamp-"));
  t.after(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  git(dir, ["init", "-b", "main"]);
  git(dir, ["config", "user.name", "Test User"]);
  git(dir, ["config", "user.email", "test@example.com"]);
  git(dir, ["config", "core.autocrlf", "false"]);

  fs.mkdirSync(path.join(dir, "crates/cw-wasm"), { recursive: true });
  fs.copyFileSync(
    path.join(REPO_ROOT, "crates/cw-wasm/inputs-hash.sh"),
    path.join(dir, "crates/cw-wasm/inputs-hash.sh"),
  );

  writeFile(dir, "crates/cw-domain/src/lib.rs", "pub fn answer() -> u32 { 42 }\n");
  writeFile(dir, "config/rules.yaml", "version: 1\n");
  writeFile(dir, "Cargo.toml", "[workspace]\n");
  writeFile(dir, "Cargo.lock", "# lock\n");

  for (const artifact of REQUIRED_ARTIFACTS) {
    writeFile(dir, artifact, "stub\n");
  }

  git(dir, ["add", "."]);
  const hash = computeExpectedHash(dir);
  writeFile(dir, "src/lib/wasm/INPUTS.sha256", `${hash}\n`);
  git(dir, ["add", "src/lib/wasm/INPUTS.sha256"]);
  git(dir, ["commit", "-m", "initial"]);

  return dir;
}

function runCheck(cwd, args = []) {
  return spawnSync(process.execPath, [SCRIPT_PATH, ...args], {
    cwd,
    encoding: "utf8",
  });
}

test("default working-tree mode passes when INPUTS.sha256 matches index hash", (t) => {
  const repo = createTempRepo(t);

  const result = runCheck(repo);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /WASM stamp up to date\./);
});

test("default working-tree mode fails when working-tree INPUTS.sha256 is stale", (t) => {
  const repo = createTempRepo(t);
  writeFile(repo, "src/lib/wasm/INPUTS.sha256", "0000000000000000\n");

  const result = runCheck(repo);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /src\/lib\/wasm is stale/);
});

test("default working-tree mode reads working tree even if staged INPUTS.sha256 is stale", (t) => {
  const repo = createTempRepo(t);

  writeFile(repo, "crates/cw-domain/src/lib.rs", "pub fn answer() -> u32 { 43 }\n");
  git(repo, ["add", "crates/cw-domain/src/lib.rs"]);

  // Update working-tree INPUTS.sha256 without staging it.
  const newHash = computeExpectedHash(repo);
  writeFile(repo, "src/lib/wasm/INPUTS.sha256", `${newHash}\n`);

  const result = runCheck(repo);
  assert.equal(result.status, 0, result.stderr);
});

test("--staged fails when staged INPUTS.sha256 is stale even if working tree is updated", (t) => {
  const repo = createTempRepo(t);

  writeFile(repo, "crates/cw-domain/src/lib.rs", "pub fn answer() -> u32 { 43 }\n");
  git(repo, ["add", "crates/cw-domain/src/lib.rs"]);

  // Update working-tree INPUTS.sha256 without staging it.
  const newHash = computeExpectedHash(repo);
  writeFile(repo, "src/lib/wasm/INPUTS.sha256", `${newHash}\n`);

  const result = runCheck(repo, ["--staged"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Staged src\/lib\/wasm\/INPUTS\.sha256 is stale/);
});

test("--staged passes when staged INPUTS.sha256 matches even if working tree is dirty", (t) => {
  const repo = createTempRepo(t);

  writeFile(repo, "crates/cw-domain/src/lib.rs", "pub fn answer() -> u32 { 43 }\n");
  git(repo, ["add", "crates/cw-domain/src/lib.rs"]);

  const newHash = computeExpectedHash(repo);
  writeFile(repo, "src/lib/wasm/INPUTS.sha256", `${newHash}\n`);
  git(repo, ["add", "src/lib/wasm/INPUTS.sha256"]);

  // Dirty working-tree stamp after staging.
  writeFile(repo, "src/lib/wasm/INPUTS.sha256", "stale-working-tree\n");

  const result = runCheck(repo, ["--staged"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /WASM stamp up to date\./);
});

test("--staged fails with actionable message when INPUTS.sha256 is missing from the Git index", (t) => {
  const repo = createTempRepo(t);
  git(repo, ["rm", "--cached", "src/lib/wasm/INPUTS.sha256"]);

  const result = runCheck(repo, ["--staged"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Missing staged src\/lib\/wasm\/INPUTS\.sha256 in the Git index/);
  assert.doesNotMatch(result.stderr, /Error: Command failed/);
});
