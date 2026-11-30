import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/*
 * Punctuation guard (v7). Em dashes and middle dots read as machine-written filler in Spanish UI
 * copy, so neither may appear in anything a visitor reads:
 *   - src/**: string literals, template text and JSX text in .ts/.tsx (parsed with the TypeScript
 *     compiler, so comments never count), plus CSS outside comments (`content:`);
 *   - content/**: every file (MDX, YAML, JSON), with .ts/.tsx parsed like src/.
 * Tests (*.test.*, *.spec.*) are skipped. Fix a hit with a comma, colon, period, parentheses or a
 * line break; never change a fact or a source.
 */

const BANNED = /[—·]/g; // — em dash, · middle dot
const NAMES: Record<string, string> = { "—": "em dash", "·": "middle dot" };

const root = process.cwd();

function files(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...files(p));
    else out.push(p);
  }
  return out;
}

const isTest = (p: string) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(p);

type Hit = { file: string; line: number; char: string; text: string };

function hitsInText(file: string, text: string, offsetLine = 0): Hit[] {
  const out: Hit[] = [];
  text.split("\n").forEach((line, i) => {
    for (const m of line.matchAll(BANNED)) {
      out.push({ file, line: offsetLine + i + 1, char: m[0], text: line.trim().slice(0, 100) });
    }
  });
  return out;
}

/** Hits inside string literals, template text and JSX text only (comments are not nodes). */
function hitsInScript(file: string, source: string): Hit[] {
  const kind = file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind);
  const out: Hit[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node) || ts.isJsxText(node)) {
      if (/[—·]/.test(node.text)) {
        const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
        out.push(...hitsInText(file, node.text, line));
      }
    }
    node.forEachChild(visit);
  };
  visit(sf);
  return out;
}

const rel = (p: string) => relative(root, p).replaceAll("\\", "/");

function scan(dir: string, allFiles: boolean): Hit[] {
  const out: Hit[] = [];
  for (const file of files(join(root, dir))) {
    if (isTest(file)) continue;
    if (/\.(ts|tsx)$/.test(file)) out.push(...hitsInScript(rel(file), readFileSync(file, "utf8")));
    else if (file.endsWith(".css")) {
      const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, (c) =>
        c.replace(/[^\n]/g, " "),
      );
      out.push(...hitsInText(rel(file), css));
    } else if (allFiles && /\.(mdx?|ya?ml|json|txt)$/.test(file)) {
      out.push(...hitsInText(rel(file), readFileSync(file, "utf8")));
    }
  }
  return out;
}

const report = (hits: Hit[]) =>
  hits.map((h) => `${h.file}:${h.line} ${NAMES[h.char]}: ${h.text}`).join("\n");

describe("punctuation guard: no em dash or middle dot in UI copy", () => {
  it("src/ (string literals, JSX text, CSS outside comments)", () => {
    const hits = scan("src", false);
    expect(hits, report(hits)).toEqual([]);
    // Scans every file under src/; slow on Windows when other builds share the machine.
  }, 60_000);

  it("content/ (every file)", () => {
    const hits = scan("content", true);
    expect(hits, report(hits)).toEqual([]);
  }, 60_000);

  it("the page title template uses a vertical bar", () => {
    const layout = readFileSync(join(root, "src/app/layout.tsx"), "utf8");
    expect(layout).toContain("template: `%s | ${SITE.name}`");
  });

  it("catches a planted hit and ignores comments", () => {
    const sample = `// a comment — with a dash\nconst a = "uno · dos";\n/* · */ const b = <p>tres — cuatro</p>;`;
    const found = hitsInScript("x.tsx", sample).map((h) => h.char);
    expect(found).toEqual(["·", "—"]);
  });
});
