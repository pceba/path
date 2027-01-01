import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { isIgnoredPath, shouldBuildFromFiles } from "./vercel-ignore.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../..");
const SCRIPT_PATH = path.join(__dirname, "vercel-ignore.mjs");

function git(cwd, args) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

function createTempRepo(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "path-vercel-ignore-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  git(dir, ["init", "-b", "main"]);
  git(dir, ["config", "user.name", "Test"]);
  git(dir, ["config", "user.email", "test@example.com"]);
  return dir;
}

function commitFiles(dir, files, message) {
  for (const [relPath, content] of Object.entries(files)) {
    const fullPath = path.join(dir, relPath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, content, "utf8");
  }
  git(dir, ["add", "."]);
  git(dir, ["commit", "-m", message]);
  return git(dir, ["rev-parse", "HEAD"]);
}

function runIgnoreScript(cwd, extraEnv = {}) {
  const env = { ...process.env };
  delete env.VERCEL;
  delete env.VERCEL_ENV;
  delete env.VERCEL_GIT_COMMIT_REF;
  delete env.VERCEL_GIT_PREVIOUS_SHA;
  return spawnSync(process.execPath, [SCRIPT_PATH], {
    cwd,
    env: { ...env, ...extraEnv },
    encoding: "utf8",
  });
}

test("vercel.json enables only main deployments and invokes vercel-ignore.mjs", () => {
  const vercelJsonPath = path.join(REPO_ROOT, "vercel.json");
  const config = JSON.parse(fs.readFileSync(vercelJsonPath, "utf8"));

  assert.equal(config.git?.deploymentEnabled?.["**"], false);
  assert.equal(config.git?.deploymentEnabled?.main, true);
  assert.equal("*" in (config.git?.deploymentEnabled ?? {}), false);
  assert.equal(config.ignoreCommand, "node scripts/ops/vercel-ignore.mjs");
});

test("isIgnoredPath excludes docs, metadata, workflow, and Rust-only paths", () => {
  const ignored = [
    "docs/ops/README.md",
    "docs/architecture.md",
    "notes/scratch.md",
    "README.md",
    "PROGRESS.md",
    "AGENTS.md",
    "LICENSE",
    ".github/workflows/ci.yml",
    ".github/dependabot.yml",
    "crates/cw-domain/src/lib.rs",
    "crates/cw-wasm/build.sh",
    ".cargo/config.toml",
    "Cargo.toml",
    "Cargo.lock",
    "deny.toml",
    "rust-toolchain.toml",
  ];

  for (const filePath of ignored) {
    assert.equal(isIgnoredPath(filePath), true, `Expected ${filePath} to be ignored`);
  }
});

test("isIgnoredPath keeps web, WASM, generated, config, content, public, and root build files", () => {
  const required = [
    "src/app/(public)/page.tsx",
    "src/lib/wasm/cw_match_wasm_bg.wasm",
    "src/lib/wasm/INPUTS.sha256",
    "src/lib/generated/Domain.ts",
    "config/rules.yaml",
    "content/industrias/consultoria/index.mdx",
    "public/robots.txt",
    "package.json",
    "package-lock.json",
    "next.config.mjs",
    "vercel.json",
    "scripts/ops/vercel-ignore.mjs",
  ];

  for (const filePath of required) {
    assert.equal(isIgnoredPath(filePath), false, `Expected ${filePath} to trigger build`);
  }
});

test("shouldBuildFromFiles triggers a build when any web file is mixed with ignored files", () => {
  const result = shouldBuildFromFiles([
    "docs/ops/README.md",
    "crates/cw-domain/src/lib.rs",
    "src/lib/wasm/INPUTS.sha256",
  ]);
  assert.equal(result.shouldBuild, true);
  assert.deepEqual(result.triggerFiles, ["src/lib/wasm/INPUTS.sha256"]);

  const skipResult = shouldBuildFromFiles([
    "docs/ops/README.md",
    ".github/workflows/ci.yml",
    "Cargo.lock",
  ]);
  assert.equal(skipResult.shouldBuild, false);
  assert.deepEqual(skipResult.triggerFiles, []);
});

test("CLI exits 0 for docs-only, workflow-only, and Rust-only commits", (t) => {
  const dir = createTempRepo(t);
  commitFiles(dir, { "README.md": "init\n" }, "init");

  commitFiles(dir, { "docs/ops/README.md": "docs update\n", "AGENTS.md": "rules\n" }, "docs only");
  assert.equal(runIgnoreScript(dir).status, 0);

  commitFiles(dir, { ".github/workflows/ci.yml": "name: CI\n" }, "workflow only");
  assert.equal(runIgnoreScript(dir).status, 0);

  commitFiles(
    dir,
    { "crates/cw-domain/src/lib.rs": "pub fn x() {}\n", "Cargo.lock": "version = 4\n" },
    "rust only",
  );
  assert.equal(runIgnoreScript(dir).status, 0);
});

test("CLI exits 1 for commits touching src/, content/, next.config.mjs, src/lib/wasm/, or vercel.json", (t) => {
  const dir = createTempRepo(t);
  commitFiles(dir, { "README.md": "init\n" }, "init");

  for (const [label, filePath] of [
    ["src", "src/app/page.tsx"],
    ["content", "content/catalog.ts"],
    ["next.config.mjs", "next.config.mjs"],
    ["src/lib/wasm", "src/lib/wasm/INPUTS.sha256"],
    ["vercel.json", "vercel.json"],
  ]) {
    commitFiles(dir, { [filePath]: `change-${label}\n` }, `touch ${label}`);
    const res = runIgnoreScript(dir);
    assert.equal(res.status, 1, `Expected exit 1 for ${label}, got ${res.status}: ${res.stdout}`);
  }
});

test("CLI fails open (exits 1) when base commit is unavailable or shallow", (t) => {
  // Initial commit (no HEAD^)
  const singleCommitDir = createTempRepo(t);
  commitFiles(singleCommitDir, { "README.md": "only commit\n" }, "initial");
  assert.equal(runIgnoreScript(singleCommitDir).status, 1);

  // Shallow clone (--depth 1)
  const originDir = createTempRepo(t);
  commitFiles(originDir, { "README.md": "v1\n" }, "first");
  commitFiles(originDir, { "docs/guide.md": "v2\n" }, "second docs-only");

  const shallowDir = fs.mkdtempSync(path.join(os.tmpdir(), "path-vercel-shallow-"));
  t.after(() => fs.rmSync(shallowDir, { recursive: true, force: true }));
  execFileSync("git", ["clone", "--depth", "1", `file://${originDir}`, shallowDir], {
    stdio: "ignore",
  });
  assert.equal(runIgnoreScript(shallowDir).status, 1);

  // Unresolvable VERCEL_GIT_PREVIOUS_SHA
  assert.equal(
    runIgnoreScript(originDir, {
      VERCEL: "1",
      VERCEL_GIT_PREVIOUS_SHA: "deadbeefdeadbeefdeadbeefdeadbeefdeadbeef",
    }).status,
    1,
  );

  // Empty VERCEL_GIT_PREVIOUS_SHA on Vercel (first deployment)
  assert.equal(
    runIgnoreScript(originDir, {
      VERCEL: "1",
      VERCEL_ENV: "production",
      VERCEL_GIT_COMMIT_REF: "main",
      VERCEL_GIT_PREVIOUS_SHA: "",
    }).status,
    1,
  );
});

test("CLI skips builds (exits 0) for non-production VERCEL_ENV or non-main VERCEL_GIT_COMMIT_REF", (t) => {
  const dir = createTempRepo(t);
  commitFiles(dir, { "src/app/page.tsx": "export default function Page() {}\n" }, "web change");

  // Preview environment skips even with empty VERCEL_GIT_PREVIOUS_SHA and web changes.
  const previewRes = runIgnoreScript(dir, {
    VERCEL: "1",
    VERCEL_ENV: "preview",
    VERCEL_GIT_PREVIOUS_SHA: "",
  });
  assert.equal(previewRes.status, 0, previewRes.stdout);

  // Slash-delimited feature and dependabot branches skip even when VERCEL_ENV is unset or production.
  for (const branch of ["feat/vercel-web-analytics", "dependabot/npm_and_yarn/next"]) {
    const branchRes = runIgnoreScript(dir, {
      VERCEL: "1",
      VERCEL_GIT_COMMIT_REF: branch,
      VERCEL_GIT_PREVIOUS_SHA: "",
    });
    assert.equal(branchRes.status, 0, `Expected exit 0 for ${branch}: ${branchRes.stdout}`);

    const prodBranchRes = runIgnoreScript(dir, {
      VERCEL: "1",
      VERCEL_ENV: "production",
      VERCEL_GIT_COMMIT_REF: branch,
      VERCEL_GIT_PREVIOUS_SHA: "",
    });
    assert.equal(
      prodBranchRes.status,
      0,
      `Expected exit 0 for ${branch} even with VERCEL_ENV=production: ${prodBranchRes.stdout}`,
    );
  }

  // Production on main with empty VERCEL_GIT_PREVIOUS_SHA still fails open (exits 1).
  const mainRes = runIgnoreScript(dir, {
    VERCEL: "1",
    VERCEL_ENV: "production",
    VERCEL_GIT_COMMIT_REF: "main",
    VERCEL_GIT_PREVIOUS_SHA: "",
  });
  assert.equal(mainRes.status, 1, mainRes.stdout);
});

test("CLI uses VERCEL_GIT_PREVIOUS_SHA across multi-commit pushes", (t) => {
  const dir = createTempRepo(t);
  const baseSha = commitFiles(dir, { "README.md": "v1\n" }, "base");
  commitFiles(dir, { "src/app/page.tsx": "export default function Page() {}\n" }, "web change");
  commitFiles(dir, { "docs/ops/README.md": "docs follow-up\n" }, "docs follow-up");

  // Comparing against baseSha detects the earlier web change even though HEAD is docs-only.
  const webSpan = runIgnoreScript(dir, {
    VERCEL: "1",
    VERCEL_GIT_PREVIOUS_SHA: baseSha,
  });
  assert.equal(webSpan.status, 1);

  // Comparing across only docs/Rust commits skips the build.
  const afterWebSha = git(dir, ["rev-parse", "HEAD"]);
  commitFiles(dir, { "crates/cw-domain/src/lib.rs": "pub fn y() {}\n" }, "rust follow-up");
  commitFiles(dir, { ".github/workflows/ci.yml": "name: CI\n" }, "ci follow-up");
  const nonWebSpan = runIgnoreScript(dir, {
    VERCEL: "1",
    VERCEL_GIT_PREVIOUS_SHA: afterWebSha,
  });
  assert.equal(nonWebSpan.status, 0);
});
