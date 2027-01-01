import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const REPO_ROOT = path.resolve(import.meta.dirname, "../..");
const CI_WORKFLOW_PATH = path.join(REPO_ROOT, ".github/workflows/ci.yml");

function extractSupabaseCaseBlock(workflowContent) {
  const caseBlocks = workflowContent.matchAll(/^[ \t]*case "\$file" in[\s\S]*?^[ \t]*esac$/gm);
  for (const match of caseBlocks) {
    if (match[0].includes("supabase=true")) {
      return match[0];
    }
  }
  throw new Error("Could not find supabase case block in .github/workflows/ci.yml");
}

function evaluateSupabaseFilter(t, caseBlock, files) {
  const script = [
    "set -euo pipefail",
    "while IFS= read -r file; do",
    "  supabase=false",
    caseBlock,
    '  printf "%s\\t%s\\n" "$file" "$supabase"',
    "done",
  ].join("\n");

  const syntaxCheck = spawnSync("bash", ["-n"], {
    input: script,
    encoding: "utf8",
  });
  if (syntaxCheck.error?.code === "ENOENT" && process.platform === "win32") {
    t.skip("bash is not available in PATH on Windows");
    return null;
  }
  assert.equal(
    syntaxCheck.status,
    0,
    `Extracted supabase case block failed bash -n: ${syntaxCheck.stderr}`,
  );

  const run = spawnSync("bash", ["-c", script], {
    input: `${files.join("\n")}\n`,
    encoding: "utf8",
  });
  assert.equal(run.status, 0, `bash execution failed: ${run.stderr}`);

  const outputs = new Map();
  for (const line of run.stdout.trimEnd().split("\n")) {
    const [filePath, value] = line.split("\t");
    outputs.set(filePath, value);
  }
  return outputs;
}

test("CI supabase path filter triggers for backend, admin, and signed-in UI paths", (t) => {
  const workflow = fs.readFileSync(CI_WORKFLOW_PATH, "utf8");
  const caseBlock = extractSupabaseCaseBlock(workflow);

  const shouldTrigger = [
    "supabase/migrations/20261201000000_init.sql",
    "src/lib/supabase/server.ts",
    "src/lib/admin/auth.ts",
    "src/lib/community/flags.ts",
    "src/lib/alerts/industries.ts",
    "src/lib/saved/query.ts",
    "src/lib/tracker/query.ts",
    "src/app/(account)/cuenta/page.tsx",
    "src/app/(account)/cuenta/guardados/page.tsx",
    "src/app/(admin)/layout.tsx",
    "src/app/(admin)/admin/page.tsx",
    "src/app/(admin)/admin/AdminDashboard.tsx",
    "src/app/(admin)/admin/admin.module.css",
    "src/app/(public)/alertas/page.tsx",
    "src/app/(public)/candidaturas/page.tsx",
    "src/components/account/AccountNav.tsx",
    "src/components/alerts/alerts.module.css",
    "src/components/tracker/TrackerView.tsx",
    "src/components/tracker/UndoBar.tsx",
    "src/components/tracker/tracker.module.css",
    "src/components/postings/SavedImportBanner.tsx",
    "src/components/postings/SavedList.tsx",
    "src/components/postings/useLocalSaved.ts",
    "src/components/postings/postings.module.css",
    "src/proxy.ts",
    "src/app/api/health/route.ts",
    "e2e/a11y-signed-in.spec.ts",
    "package.json",
    "package-lock.json",
    ".github/workflows/ci.yml",
  ];

  const results = evaluateSupabaseFilter(t, caseBlock, shouldTrigger);
  if (!results) return;
  for (const filePath of shouldTrigger) {
    assert.equal(
      results.get(filePath),
      "true",
      `Expected ${filePath} to set supabase=true in .github/workflows/ci.yml`,
    );
  }
});

test("CI supabase path filter skips unrelated public-only, content, and docs paths", (t) => {
  const workflow = fs.readFileSync(CI_WORKFLOW_PATH, "utf8");
  const caseBlock = extractSupabaseCaseBlock(workflow);

  const shouldSkip = [
    "src/app/(public)/page.tsx",
    "src/app/(public)/ofertas/page.tsx",
    "src/app/(public)/industrias/page.tsx",
    "src/components/postings/PostingsBrowser.tsx",
    "src/components/postings/PostingsSkeleton.tsx",
    "src/components/postings/format.ts",
    "src/components/postings/logic.ts",
    "src/lib/postings/query.ts",
    "content/industrias/consultoria/index.mdx",
    "docs/architecture.md",
    "AGENTS.md",
    "README.md",
    "e2e/home.spec.ts",
  ];

  const results = evaluateSupabaseFilter(t, caseBlock, shouldSkip);
  if (!results) return;
  for (const filePath of shouldSkip) {
    assert.equal(
      results.get(filePath),
      "false",
      `Expected ${filePath} to keep supabase=false in .github/workflows/ci.yml`,
    );
  }
});
