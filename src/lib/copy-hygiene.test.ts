import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const SCAN_DIRS = [join(ROOT, "src/app/(public)"), join(ROOT, "src/components")];
const EXTRA_SCAN_FILES = [
  join(ROOT, "src/lib/share/format.ts"),
  join(ROOT, "src/lib/exercises/math-drill.ts"),
  join(ROOT, "src/lib/study/planner.ts"),
];

/** Excluded paths (relative to repo root): legal tables and non-visible search keyword maps. */
const EXCLUDED_PATHS = new Set(["src/components/nav/palette-data.ts"]);
const EXCLUDED_PREFIXES = ["src/app/(public)/legal/"];

type CopyRule = {
  id: string;
  pattern: RegExp;
  message: string;
};

const BANNED_COPY_RULES: readonly CopyRule[] = [
  {
    id: "byok",
    pattern: /\bBYOK\b/i,
    message: 'Avoid developer acronym "BYOK" in student-facing UI; use "tu clave".',
  },
  {
    id: "exhibit-drill",
    pattern: /\bExhibit\s+Drill\b/i,
    message: 'Avoid internal name "Exhibit Drill" in student-facing UI; use "lectura de gráficos".',
  },
  {
    id: "exhibit-1",
    pattern: /\bExhibit\s+1\b/i,
    message: 'Avoid English "Exhibit 1" in student-facing UI; use "Tabla 1".',
  },
  {
    id: "checklist",
    pattern: /\bChecklist\b/i,
    message: 'Avoid English "Checklist" in student-facing UI; use "Lista".',
  },
  {
    id: "sprint",
    pattern: /\bSprint\b/i,
    message: 'Avoid English "Sprint" in student-facing UI; use "contrarreloj".',
  },
  {
    id: "no-pude",
    pattern: /\bNo\s+pude\b/i,
    message: 'Use Path\'s nosotros voice ("No hemos podido") instead of "No pude".',
  },
];

const INTERNAL_PROP_NAMES = new Set(["id", "testId", "href", "className", "key"]);

function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectSourceFiles(full));
      continue;
    }
    if (!/\.(ts|tsx)$/.test(entry.name)) continue;
    if (/\.(test|spec)\.(ts|tsx)$/.test(entry.name)) continue;
    const rel = relative(ROOT, full).replaceAll("\\", "/");
    if (EXCLUDED_PATHS.has(rel)) continue;
    if (EXCLUDED_PREFIXES.some((prefix) => rel.startsWith(prefix))) continue;
    out.push(full);
  }
  return out;
}

export type CopyViolation = {
  file: string;
  line: number;
  ruleId: string;
  snippet: string;
  message: string;
};

function isInternalLiteralNode(node: ts.Node): boolean {
  const parent = node.parent;
  if (!parent) return false;

  // Static import / export module specifiers.
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) return true;

  // TypeScript type-level string literals (e.g. `Pick<Application, "checklist">`).
  if (ts.isLiteralTypeNode(parent)) return true;

  // Dynamic import("..."), DOM querySelector("[data-...]"), or DB `.select("...")` column lists.
  if (ts.isCallExpression(parent)) {
    if (parent.expression.kind === ts.SyntaxKind.ImportKeyword) return true;
    if (
      ts.isPropertyAccessExpression(parent.expression) &&
      (parent.expression.name.text === "querySelector" ||
        parent.expression.name.text === "querySelectorAll" ||
        parent.expression.name.text === "select")
    ) {
      return true;
    }
  }

  // JSX attributes for internal identifiers (data-*, testId, id, href, className, key).
  if (ts.isJsxAttribute(parent) && ts.isIdentifier(parent.name)) {
    const name = parent.name.text;
    if (name.startsWith("data-") || INTERNAL_PROP_NAMES.has(name)) return true;
  }

  // Object literal properties for internal identifiers (e.g. `{ id: "sprint-foco" }`).
  if (ts.isPropertyAssignment(parent) && ts.isIdentifier(parent.name)) {
    const name = parent.name.text;
    if (INTERNAL_PROP_NAMES.has(name)) return true;
  }

  return false;
}

/**
 * Scans a TypeScript/TSX source file via the TypeScript AST for banned user-facing copy
 * inside JSX text nodes and non-internal string/template literals.
 */
export function scanSourceForBannedCopy(source: string, fileLabel: string): CopyViolation[] {
  const scriptKind = fileLabel.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(fileLabel, source, ts.ScriptTarget.Latest, true, scriptKind);
  const violations: CopyViolation[] = [];
  const seen = new Set<string>();

  const checkText = (text: string, node: ts.Node) => {
    const trimmed = text.replace(/\s+/g, " ").trim();
    if (!trimmed) return;
    // Ignore storage keys, module paths, and hyphenated technical IDs.
    if (/^[@./a-z0-9_-]+$/i.test(trimmed) && /[@./-]/.test(trimmed)) return;

    const line = sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
    for (const rule of BANNED_COPY_RULES) {
      if (!rule.pattern.test(trimmed)) continue;
      const dedupeKey = `${line}:${rule.id}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      violations.push({
        file: fileLabel,
        line,
        ruleId: rule.id,
        snippet: trimmed.slice(0, 120),
        message: rule.message,
      });
    }
  };

  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) {
      checkText(node.text, node);
    } else if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      if (!isInternalLiteralNode(node)) {
        checkText(node.text, node);
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(sf);
  return violations;
}

describe("student-facing copy hygiene", () => {
  it("detects banned English jargon and voice breaks while ignoring comments and identifiers", () => {
    const sample = `
      // BYOK comment and Sprint 60 s comment should be ignored
      import { ByokError } from "@/lib/byok/types";
      const load = () => import("@/lib/byok/chat");
      const bestSprintScore = 10;
      const CHECKLIST = [];
      export function Demo() {
        document.querySelector("[data-sprint-restart]");
        const ok = [1].filter((c) => c > 0).length;
        const plan = { id: "sprint-foco", ok };
        return (
          <div data-testid="sprint-summary" id={plan.id}>
            <h3>Práctica con IA (BYOK)</h3>
            <button>Abrir Exhibit Drill</button>
            <h4>Exhibit 1: Datos</h4>
            <summary>Checklist previo</summary>
            <span>Sprint 60 s</span>
            <p>{"No pude convertir el feedback en tarjetas."}</p>
          </div>
        );
      }
    `;
    const found = scanSourceForBannedCopy(sample, "Demo.tsx");
    expect(found.map((v) => v.ruleId).sort()).toEqual([
      "byok",
      "checklist",
      "exhibit-1",
      "exhibit-drill",
      "no-pude",
      "sprint",
    ]);
  });

  it("enforces localized Spanish copy across student-facing UI files", () => {
    const files = [...SCAN_DIRS.flatMap(collectSourceFiles), ...EXTRA_SCAN_FILES];
    expect(files.length).toBeGreaterThan(20);

    const violations: CopyViolation[] = [];
    for (const file of files) {
      const rel = relative(ROOT, file).replaceAll("\\", "/");
      const source = readFileSync(file, "utf8");
      violations.push(...scanSourceForBannedCopy(source, rel));
    }

    expect(
      violations,
      violations
        .map((v) => `${v.file}:${v.line} [${v.ruleId}] ${v.message} -> "${v.snippet}"`)
        .join("\n"),
    ).toEqual([]);
  });
});
