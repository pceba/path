import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { scanContent, scanDirectory, shouldScanFile } from "./check-spanish-copy.mjs";

const SCRIPT_PATH = fileURLToPath(new URL("./check-spanish-copy.mjs", import.meta.url));

function withTempWorkspace(files, fn) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "path-spanish-copy-"));
  try {
    for (const [relPath, content] of Object.entries(files)) {
      const full = path.join(dir, relPath);
      mkdirSync(path.dirname(full), { recursive: true });
      writeFileSync(full, content, "utf8");
    }
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("shouldScanFile skips legal, yaml, tests, generated, and wasm paths", () => {
  assert.equal(shouldScanFile("src/components/ui/Announcement.tsx"), true);
  assert.equal(shouldScanFile("content/preparacion/entrevistas-de-caso.mdx"), true);
  assert.equal(shouldScanFile("content/legal/terms.tsx"), false);
  assert.equal(shouldScanFile("content/legal/privacy.tsx"), false);
  assert.equal(shouldScanFile("content/industrias/consultoria/claims.yaml"), false);
  assert.equal(shouldScanFile("content/preparacion/cv-templates.ts"), false);
  assert.equal(shouldScanFile("src/components/ui/Announcement.test.tsx"), false);
  assert.equal(shouldScanFile("src/lib/generated/RemotePreference.ts"), false);
});

test("scanContent flags banned English terms in TSX, TS, and MDX user-facing copy", () => {
  const tsxViolations = scanContent(
    [
      "export function Demo() {",
      "  return (",
      "    <div>",
      '      <a href="/candidaturas">Tracker de candidaturas</a>',
      '      <a href="/preparacion/ejercicios#exhibit-drill-h">Abrir Exhibit Drill</a>',
      "      <h3>Práctica con IA (BYOK)</h3>",
      "      <p>Sesión MFA verificada</p>",
      "      <p>Flags activos</p>",
      '      <ReviewedBy reviewer="founder" reviewedAt="2026-12-03" />',
      "    </div>",
      "  );",
      "}",
    ].join("\n"),
    "src/components/Demo.tsx",
  );

  assert.deepEqual(
    tsxViolations.map((v) => `${v.line}:${v.term}`),
    ["4:Tracker", "5:Exhibit Drill", "6:BYOK", "7:MFA", "8:Flags", "9:founder"],
  );

  const tsViolations = scanContent(
    [
      'export const meta = { reviewer: "founder" };',
      'export const hint = "Newsletter semanal de ventanas.";',
      'export const err = "No se pudo actualizar el flag.";',
    ].join("\n"),
    "src/lib/example.ts",
  );

  assert.deepEqual(
    tsViolations.map((v) => `${v.line}:${v.term}`),
    ["1:founder", "2:Newsletter", "3:flag"],
  );

  const mdxViolations = scanContent(
    [
      "Usa [Práctica con IA (BYOK)](/preparacion/practica-ia).",
      "Entrena tablas financieras (Exhibit Drill).",
    ].join("\n"),
    "content/preparacion/demo.mdx",
  );

  assert.deepEqual(
    mdxViolations.map((v) => `${v.line}:${v.term}`),
    ["1:BYOK", "2:Exhibit Drill"],
  );
});

test("scanContent skips comments, URLs, route/anchor IDs, keywords, and code identifiers", () => {
  const cleanCode = [
    "// Tracker, Exhibit Drill, BYOK, Newsletter, Flags, MFA, founder in comments are fine.",
    "/* Block comment mentioning BYOK and MFA */",
    'import { NewsletterForm } from "@/components/newsletter/NewsletterForm";',
    'const KEYWORDS = { "/semanal": "newsletter boletin byok tracker" };',
    'const item = { id: "flags", slug: "newsletter", keywords: "newsletter semanal", label: "Boletines" };',
    'const iconLabels = { "type-newsletter": "Boletín", flag: "Meta" };',
    'const url = "https://example.com/newsletter/byok#exhibit-drill-h";',
    'const api = fetch("/api/admin/flags/community_questions");',
    'export const meta = { reviewer: "el equipo fundador" };',
    'export const pending = { reviewer: "pendiente" };',
  ].join("\n");

  assert.deepEqual(scanContent(cleanCode, "src/components/Clean.tsx"), []);

  const cleanMdx = [
    "Usa [Práctica con IA](/preparacion/practica-ia) y [Lectura de gráficos](/preparacion/ejercicios#exhibit-drill-h).",
    "```ts",
    'const example = "BYOK Tracker Exhibit Drill";',
    "```",
  ].join("\n");

  assert.deepEqual(scanContent(cleanMdx, "content/preparacion/clean.mdx"), []);
});

test("CLI exits 0 on a clean workspace and exits 1 on a fixture containing a banned term", () => {
  withTempWorkspace(
    {
      "src/components/Good.tsx": 'export const label = "Candidaturas";\n',
      "content/legal/terms.tsx": 'export const legal = "Herramientas de IA (BYOK)";\n',
      "content/industrias/demo/claims.yaml": 'quote: "Tracker and BYOK quote"\n',
    },
    (dir) => {
      const result = scanDirectory(dir);
      assert.equal(result.violations.length, 0);
      const stdout = execFileSync(process.execPath, [SCRIPT_PATH, dir], { encoding: "utf8" });
      assert.match(stdout, /^OK:/);
    },
  );

  withTempWorkspace(
    {
      "src/components/Bad.tsx": 'export const label = "Abrir Exhibit Drill";\n',
    },
    (dir) => {
      assert.throws(
        () =>
          execFileSync(process.execPath, [SCRIPT_PATH, dir], { encoding: "utf8", stdio: "pipe" }),
        (err) => {
          assert.equal(err.status, 1);
          assert.match(String(err.stderr), /src\/components\/Bad\.tsx:1 \[Exhibit Drill\]/);
          return true;
        },
      );
    },
  );
});
