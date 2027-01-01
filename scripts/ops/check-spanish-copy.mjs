#!/usr/bin/env node
/**
 * CI guardrail for Path's Spanish UI copy rule (AGENTS.md rule 1).
 *
 * Scans user-facing strings in `src/` and `content/` for leaked English product labels and
 * internal acronyms (`Tracker`, `Exhibit Drill`, `BYOK`, `Newsletter`, `Flags`/`flag`, `MFA`,
 * and raw `founder` reviewer slugs) while skipping code comments, URLs, CSS/route identifiers,
 * search `keywords`, `claims.yaml`, and `content/legal/`.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCAN_ROOTS = ["src", "content"];
const CODE_EXTENSIONS = new Set([".ts", ".tsx"]);
const MARKDOWN_EXTENSIONS = new Set([".mdx", ".md"]);

const IGNORED_PATH_PREFIXES = ["content/legal/", "src/lib/generated/", "src/lib/wasm/"];

const IGNORED_EXACT_PATHS = new Set([
  // Contains an intentional English-language international CV template sample.
  "content/preparacion/cv-templates.ts",
]);

const SKIP_PROPERTY_KEYS = new Set([
  "id",
  "slug",
  "type",
  "icon",
  "tool",
  "keywords",
  "key",
  "action",
  "target_table",
  "href",
  "className",
  "htmlFor",
  "name",
  "aria-labelledby",
  "aria-describedby",
  "aria-controls",
  "role",
  "data-testid",
]);

/**
 * Banned terms in user-facing Spanish copy.
 * Each rule specifies a regex matched against extracted user-facing text segments.
 */
export const BANNED_COPY_RULES = [
  { term: "Exhibit Drill", pattern: /\bExhibit\s+Drill\b/i },
  { term: "BYOK", pattern: /\bBYOK\b/ },
  { term: "MFA", pattern: /\bMFA\b/ },
  { term: "Tracker", pattern: /\bTracker\b/ },
  { term: "Newsletter", pattern: /\bNewsletters?\b/i },
  { term: "Flags", pattern: /\bFlags\b/ },
  { term: "flag", pattern: /\bflags?\b/i, requireSpanishPhrase: true },
  { term: "founder", pattern: /\bRevisado\s+por\s+founder\b/i },
];

const RAW_FOUNDER_REVIEWER_RE = /\breviewer\s*[:=]\s*["']founder["']/i;

function toPosix(filePath) {
  return filePath.split(path.sep).join("/");
}

export function shouldScanFile(relPath) {
  const normalized = toPosix(relPath);
  if (IGNORED_EXACT_PATHS.has(normalized)) return false;
  if (IGNORED_PATH_PREFIXES.some((prefix) => normalized.startsWith(prefix))) return false;
  if (normalized.endsWith(".yaml") || normalized.endsWith(".yml")) return false;
  if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(normalized)) return false;

  const ext = path.extname(normalized);
  return CODE_EXTENSIONS.has(ext) || MARKDOWN_EXTENSIONS.has(ext);
}

/**
 * Strips JS/TS block and line comments while preserving newline counts so line numbers stay exact.
 */
function stripCodeComments(source) {
  let out = "";
  let i = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;

  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];

    if (inLineComment) {
      if (ch === "\n") {
        inLineComment = false;
        out += "\n";
      }
      i += 1;
      continue;
    }

    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i += 2;
        continue;
      }
      if (ch === "\n") out += "\n";
      i += 1;
      continue;
    }

    if (inSingle || inDouble || inTemplate) {
      out += ch;
      if (ch === "\\" && i + 1 < source.length) {
        out += next;
        i += 2;
        continue;
      }
      if (inSingle && ch === "'") inSingle = false;
      else if (inDouble && ch === '"') inDouble = false;
      else if (inTemplate && ch === "`") inTemplate = false;
      i += 1;
      continue;
    }

    if (ch === "/" && next === "/") {
      inLineComment = true;
      i += 2;
      continue;
    }
    if (ch === "/" && next === "*") {
      inBlockComment = true;
      i += 2;
      continue;
    }

    if (ch === "'") inSingle = true;
    else if (ch === '"') inDouble = true;
    else if (ch === "`") inTemplate = true;

    out += ch;
    i += 1;
  }

  return out;
}

function isUrlOrIdentifier(text) {
  const trimmed = text.trim();
  if (!trimmed) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^mailto:/i.test(trimmed)) return true;
  if (/^\/[a-z0-9/_.?=&%#-]*$/i.test(trimmed)) return true;
  if (/^#[a-z0-9_-]+$/i.test(trimmed)) return true;
  if (/^[a-z0-9]+(?:[-_.][a-z0-9]+)+$/i.test(trimmed)) return true;
  return false;
}

function stripUrlsAndCodeFromText(text) {
  return text
    .replace(/https?:\/\/\S+/gi, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/\$\{[^}]*\}/g, " ");
}

function checkSegment(segment, filePath, lineNumber, rawLine, violations) {
  const cleaned = stripUrlsAndCodeFromText(segment);
  if (!cleaned.trim() || isUrlOrIdentifier(cleaned)) return;

  const matchedTerms = new Set();
  for (const rule of BANNED_COPY_RULES) {
    if (rule.term === "flag" && matchedTerms.has("Flags")) continue;
    if (rule.requireSpanishPhrase) {
      // Avoid flagging standalone identifier strings like "flag" or "flags"; require phrase context.
      if (!/\s/.test(cleaned.trim())) continue;
    }
    if (rule.pattern.test(cleaned)) {
      matchedTerms.add(rule.term);
      violations.push({
        file: filePath,
        line: lineNumber,
        term: rule.term,
        excerpt: rawLine.trim(),
      });
    }
  }
}

function scanMarkdown(content, filePath) {
  const violations = [];
  const lines = content.split("\n");
  let inFence = false;

  for (let idx = 0; idx < lines.length; idx += 1) {
    const rawLine = lines[idx];
    const trimmed = rawLine.trim();
    if (trimmed.startsWith("```") || trimmed.startsWith("~~~")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    if (trimmed.startsWith("import ") || trimmed.startsWith("export ")) continue;

    // Strip markdown link destinations `[label](url)` -> `[label]()` so URLs are not scanned.
    const withoutLinkUrls = rawLine.replace(/\]\([^)]+\)/g, "]()");
    checkSegment(withoutLinkUrls, filePath, idx + 1, rawLine, violations);
  }

  return violations;
}

function scanCode(content, filePath) {
  const violations = [];
  const stripped = stripCodeComments(content);
  const rawLines = content.split("\n");
  const lines = stripped.split("\n");
  const isTsx = filePath.endsWith(".tsx");

  let inKeywordsBlock = false;
  let keywordsBraceDepth = 0;

  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    const rawLine = rawLines[idx] ?? line;
    const trimmed = line.trim();
    if (!trimmed) continue;

    // Track `const KEYWORDS = { ... }` blocks so search keywords are skipped.
    if (/\bKEYWORDS\b/.test(trimmed) && trimmed.includes("{")) {
      inKeywordsBlock = true;
      keywordsBraceDepth =
        (trimmed.match(/\{/g)?.length ?? 0) - (trimmed.match(/\}/g)?.length ?? 0);
      if (keywordsBraceDepth <= 0) inKeywordsBlock = false;
      continue;
    }
    if (inKeywordsBlock) {
      keywordsBraceDepth +=
        (trimmed.match(/\{/g)?.length ?? 0) - (trimmed.match(/\}/g)?.length ?? 0);
      if (keywordsBraceDepth <= 0) inKeywordsBlock = false;
      continue;
    }

    if (
      trimmed.startsWith("import ") ||
      trimmed.startsWith("export type ") ||
      trimmed.startsWith("export interface ") ||
      trimmed.startsWith("type ") ||
      trimmed.startsWith("interface ")
    ) {
      continue;
    }

    if (RAW_FOUNDER_REVIEWER_RE.test(line)) {
      violations.push({
        file: filePath,
        line: idx + 1,
        term: "founder",
        excerpt: rawLine.trim(),
      });
    }

    // Skip single-line `keywords: "..."` properties.
    if (/^\s*keywords\s*:/.test(line)) continue;

    // 1. Scan string and template literals on the line.
    const literalRe = /(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
    for (const match of line.matchAll(literalRe)) {
      const value = match[2];
      const matchStart = match.index ?? 0;
      const matchEnd = matchStart + match[0].length;
      const before = line.slice(0, matchStart);
      const after = line.slice(matchEnd).trimStart();

      // Skip object property keys like `"type-newsletter": "Boletín"`.
      if (after.startsWith(":")) continue;

      // Skip values assigned to non-user-facing identifier keys/attributes.
      const keyMatch = /([a-zA-Z0-9_-]+)\s*[:=]\s*$/.exec(before);
      if (keyMatch && SKIP_PROPERTY_KEYS.has(keyMatch[1])) continue;

      // Skip `fetch(...)`, `.from(...)`, `.eq(...)`, `.select(...)`, `localStorage.*(...)`, `ROUTES.*`.
      if (
        /\b(?:fetch|from|eq|select|getItem|setItem|removeItem|revalidateTag)\s*\(\s*$/.test(before)
      ) {
        continue;
      }

      // Skip TypeScript union literal types (`"a" | "b"`).
      if (/^\s*\|/.test(after) || /\|\s*$/.test(before)) continue;

      checkSegment(value, filePath, idx + 1, rawLine, violations);
    }

    // 2. For TSX files, also scan visible JSX text outside tags and `{...}` expressions.
    if (isTsx) {
      const looksLikeJsStatement =
        /^(?:const|let|var|function|return|if|else|for|while|switch|case|try|catch|finally|class|async|await|throw|break|continue|default|export)\b/.test(
          trimmed,
        ) ||
        (/[;{}]$/.test(trimmed) && !trimmed.includes("<"));

      if (!looksLikeJsStatement) {
        const jsxText = line
          .replace(/<[^>]*>/g, " ")
          .replace(/\{[^}]*\}/g, " ")
          .replace(/["'`][^"'`]*["'`]/g, " ");
        // Only treat remaining text as JSX prose if it doesn't look like raw TS syntax.
        if (
          jsxText.trim() &&
          !/[=;{}]/.test(jsxText) &&
          !/^\s*[a-zA-Z0-9_.]+\s*:/.test(jsxText) &&
          !/^\s*[a-zA-Z0-9_.]+\s*\(/.test(jsxText)
        ) {
          checkSegment(jsxText, filePath, idx + 1, rawLine, violations);
        }
      }
    }
  }

  return violations;
}

export function scanContent(content, filePath) {
  const normalized = toPosix(filePath);
  const ext = path.extname(normalized);
  if (MARKDOWN_EXTENSIONS.has(ext)) {
    return scanMarkdown(content, normalized);
  }
  if (CODE_EXTENSIONS.has(ext)) {
    return scanCode(content, normalized);
  }
  return [];
}

function collectFiles(rootDir, currentDir, out) {
  let entries;
  try {
    entries = readdirSync(currentDir);
  } catch {
    return;
  }

  for (const name of entries) {
    const full = path.join(currentDir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      collectFiles(rootDir, full, out);
    } else if (stat.isFile()) {
      const rel = toPosix(path.relative(rootDir, full));
      if (shouldScanFile(rel)) {
        out.push({ full, rel });
      }
    }
  }
}

export function scanDirectory(rootDir) {
  const files = [];
  for (const sub of SCAN_ROOTS) {
    collectFiles(rootDir, path.join(rootDir, sub), files);
  }
  files.sort((a, b) => a.rel.localeCompare(b.rel));

  const violations = [];
  for (const file of files) {
    const content = readFileSync(file.full, "utf8");
    violations.push(...scanContent(content, file.rel));
  }
  return { filesScanned: files.length, violations };
}

function runCli() {
  const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : process.cwd();
  const { filesScanned, violations } = scanDirectory(targetDir);

  if (violations.length > 0) {
    console.error("Spanish UI copy guardrail failed:");
    for (const v of violations) {
      console.error(` - ${v.file}:${v.line} [${v.term}]: ${v.excerpt}`);
    }
    process.exit(1);
  }

  console.log(`OK: Spanish UI copy guardrail verified (${filesScanned} files scanned).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli();
}
