#!/usr/bin/env node
/**
 * Claims ledger validator for Path content guides.
 * Zero external dependencies (Node built-ins only).
 *
 * Usage:
 *   node scripts/content/check-claims.mjs <claims.yaml> [options]
 *
 * Options:
 *   --cache-dir <dir>      Cache directory (default: .cache/claims)
 *   --meta <path>          Path to sibling meta.ts (default: <claims-dir>/meta.ts)
 *   --strict-count         Fail if ledger has fewer than --min-claims entries (default 60)
 *   --min-claims <n>       Minimum entries when --strict-count is used (default: 60)
 *   --allow-empty-ledger   Allow 0 entries cleanly (default unless --strict-count is set)
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cacheFilenameForUrl } from "./fetch-page.mjs";

const DEFAULT_CACHE_DIR = ".cache/claims";
const REQUIRED_FIELDS = [
  "id",
  "chapter",
  "claim",
  "kind",
  "tier",
  "source",
  "quote",
  "url",
  "checked_at",
  "checked_by",
  "reviewed_by",
];
const VALID_KINDS = new Set(["fact", "experience", "estimate"]);

const FIRM_PATTERN =
  /\b(?:McKinsey(?:\s*&\s*Company)?|BCG|Boston\s+Consulting\s+Group|Bain(?:\s*&\s*Company)?|Oliver\s+Wyman|Kearney|Roland\s+Berger|EY-Parthenon|Monitor\s+Deloitte|Deloitte|PwC|EY|KPMG|Accenture|Capgemini|MBB|Big\s+(?:Four|4))\b|Strategy&/i;

const CURRENCY_OR_K_FIGURE_PATTERN = /\b\d[\d.,]*\s*(?:€|eur\b|euros?\b|k\b|mil\s+euros|\$|usd\b)/i;

const PAY_TERM_WITH_NUMBER_PATTERN =
  /\b(?:sueldos?|salarios?|remuneraci[oó]n|compensaci[oó]n|banda\s+salarial|bonus|paga[rn]?|cobra[rn]?)\b[^.]{0,50}\b\d+(?:[.,]\d+)?\b/i;

const UNIVERSIDADES_TARGET_PATTERN = /\buniversidades?\s+target\b/i;

/**
 * Strip inline `#` comment outside single/double quotes when `#` is preceded by whitespace
 * or at start of string (preserving `#fragment` in URLs).
 * @param {string} raw
 * @returns {string}
 */
function stripYamlComment(raw) {
  let quote = null;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (quote === "'") {
      if (ch === "'" && raw[i + 1] === "'") {
        i += 1;
      } else if (ch === "'") {
        quote = null;
      }
      continue;
    }
    if (quote === '"') {
      if (ch === "\\") {
        i += 1;
      } else if (ch === '"') {
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (ch === "#" && (i === 0 || /\s/.test(raw[i - 1]))) {
      return raw.slice(0, i).trimEnd();
    }
  }
  return raw.trimEnd();
}

/**
 * Parse a single YAML scalar (single-quoted, double-quoted, or plain).
 * @param {string} rawValue
 * @returns {string | number | null}
 */
function parseYamlScalar(rawValue) {
  const cleaned = stripYamlComment(rawValue).trim();
  if (cleaned === "" || cleaned === "null" || cleaned === "~") {
    return null;
  }

  if (cleaned.startsWith("'") && cleaned.endsWith("'") && cleaned.length >= 2) {
    return cleaned.slice(1, -1).replace(/''/g, "'");
  }

  if (cleaned.startsWith('"') && cleaned.endsWith('"') && cleaned.length >= 2) {
    const inner = cleaned.slice(1, -1);
    let out = "";
    for (let i = 0; i < inner.length; i += 1) {
      const ch = inner[i];
      if (ch === "\\" && i + 1 < inner.length) {
        const next = inner[i + 1];
        i += 1;
        if (next === "n") out += "\n";
        else if (next === "t") out += "\t";
        else if (next === "r") out += "\r";
        else if (next === '"') out += '"';
        else if (next === "\\") out += "\\";
        else out += next;
      } else {
        out += ch;
      }
    }
    return out;
  }

  if (/^-?\d+$/.test(cleaned)) {
    return Number.parseInt(cleaned, 10);
  }

  return cleaned;
}

/**
 * Minimal YAML parser for `claims.yaml` (`claims: []` or list of claim mappings).
 * Supports `#` comments, single/double quoted scalars, and plain scalars.
 * @param {string} yamlText
 * @returns {Record<string, string | number | null>[]}
 */
export function parseClaimsYaml(yamlText) {
  const claims = [];
  let current = null;
  let inClaimsSection = false;

  const lines = String(yamlText).split(/\r?\n/);
  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const rawLine = lines[lineIdx];
    const noComment = stripYamlComment(rawLine);
    if (!noComment.trim()) continue;

    const trimmed = noComment.trim();

    if (/^claims\s*:\s*\[\s*\]\s*$/.test(trimmed)) {
      inClaimsSection = true;
      current = null;
      continue;
    }

    if (/^claims\s*:\s*$/.test(trimmed)) {
      inClaimsSection = true;
      continue;
    }

    // List item start: `- key: value`
    const itemMatch = trimmed.match(/^-\s+([A-Za-z0-9_]+)\s*:(.*)$/);
    if (itemMatch) {
      if (!inClaimsSection && !rawLine.startsWith(" ")) {
        inClaimsSection = true;
      }
      current = {};
      claims.push(current);
      current[itemMatch[1]] = parseYamlScalar(itemMatch[2]);
      continue;
    }

    // Continuation key-value inside current object
    const kvMatch = trimmed.match(/^([A-Za-z0-9_]+)\s*:(.*)$/);
    if (kvMatch && current) {
      current[kvMatch[1]] = parseYamlScalar(kvMatch[2]);
      continue;
    }

    throw new Error(`Unsupported YAML syntax at line ${lineIdx + 1}: ${rawLine}`);
  }

  return claims;
}

/**
 * Normalize whitespace and straight/curly quotes ONLY.
 * Strictly preserves Spanish accents (á, é, í, ó, ú, ü) and ñ/Ñ.
 * @param {string} text
 * @returns {string}
 */
export function normalizeForQuoteMatch(text) {
  return String(text)
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Count whitespace-delimited words in a quote.
 * @param {string} text
 * @returns {number}
 */
export function countWords(text) {
  const trimmed = String(text ?? "").trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

/**
 * Validate `YYYY-MM-DD` as a real calendar date.
 * @param {unknown} dateStr
 * @returns {boolean}
 */
export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== "string") return false;
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10);
  const day = Number.parseInt(match[3], 10);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day;
}

/**
 * Detect banned patterns in a claim sentence:
 * 1) Firm name + salary figure in the same claim
 * 2) «universidades target»
 * @param {string} claimText
 * @returns {string | null}
 */
export function detectBannedClaimPattern(claimText) {
  const text = String(claimText ?? "");
  if (UNIVERSIDADES_TARGET_PATTERN.test(text)) {
    return 'Banned phrase "universidades target" found in claim.';
  }
  if (
    FIRM_PATTERN.test(text) &&
    (CURRENCY_OR_K_FIGURE_PATTERN.test(text) || PAY_TERM_WITH_NUMBER_PATTERN.test(text))
  ) {
    return "Banned pattern: firm name combined with pay/salary figure in the same claim.";
  }
  return null;
}

/**
 * Count entries in `export const sources = [ ... ]` inside a `meta.ts` file.
 * @param {string} metaTsContent
 * @returns {number}
 */
export function extractMetaSourceCount(metaTsContent) {
  const match = metaTsContent.match(/export\s+const\s+sources\b[^=]*=\s*\[/);
  if (!match || match.index === undefined) {
    throw new Error("Could not find `export const sources = [` in meta.ts.");
  }

  let i = match.index + match[0].length;
  let arrayDepth = 1;
  let braceDepth = 0;
  let count = 0;
  let state = "code"; // code | single | double | template | lineComment | blockComment

  while (i < metaTsContent.length && arrayDepth > 0) {
    const ch = metaTsContent[i];
    const next = metaTsContent[i + 1];

    if (state === "lineComment") {
      if (ch === "\n") state = "code";
      i += 1;
      continue;
    }
    if (state === "blockComment") {
      if (ch === "*" && next === "/") {
        state = "code";
        i += 2;
      } else {
        i += 1;
      }
      continue;
    }
    if (state === "single" || state === "double" || state === "template") {
      if (ch === "\\") {
        i += 2;
        continue;
      }
      if (
        (state === "single" && ch === "'") ||
        (state === "double" && ch === '"') ||
        (state === "template" && ch === "`")
      ) {
        state = "code";
      }
      i += 1;
      continue;
    }

    if (ch === "/" && next === "/") {
      state = "lineComment";
      i += 2;
      continue;
    }
    if (ch === "/" && next === "*") {
      state = "blockComment";
      i += 2;
      continue;
    }
    if (ch === "'") {
      state = "single";
      i += 1;
      continue;
    }
    if (ch === '"') {
      state = "double";
      i += 1;
      continue;
    }
    if (ch === "`") {
      state = "template";
      i += 1;
      continue;
    }

    if (ch === "[") {
      arrayDepth += 1;
    } else if (ch === "]") {
      arrayDepth -= 1;
    } else if (ch === "{") {
      if (arrayDepth === 1 && braceDepth === 0) {
        count += 1;
      }
      braceDepth += 1;
    } else if (ch === "}") {
      braceDepth = Math.max(0, braceDepth - 1);
    }

    i += 1;
  }

  return count;
}

function stripCacheHeader(rawCacheText) {
  const match = String(rawCacheText).match(
    /^URL:\s*[^\r\n]*\r?\nFETCHED:\s*[^\r\n]*\r?\n\r?\n([\s\S]*)$/,
  );
  return match ? match[1] : String(rawCacheText);
}

/**
 * Validate parsed claims against schema, meta.ts source bounds, banned patterns,
 * and verbatim cached page quotes.
 * @param {Record<string, string | number | null>[]} claims
 * @param {{
 *   cacheDir?: string,
 *   metaSourceCount?: number | null,
 *   allowEmptyLedger?: boolean,
 *   minClaims?: number,
 *   readCacheFile?: (cachePath: string) => string | null,
 * }} [options]
 * @returns {{ ok: boolean, errors: string[], warnings: string[], checkedCount: number }}
 */
export function validateClaims(claims, options = {}) {
  const {
    cacheDir = DEFAULT_CACHE_DIR,
    metaSourceCount = null,
    allowEmptyLedger = true,
    minClaims = 0,
    readCacheFile = (cachePath) => (existsSync(cachePath) ? readFileSync(cachePath, "utf8") : null),
  } = options;

  const errors = [];
  const warnings = [];

  if (!Array.isArray(claims)) {
    return { ok: false, errors: ["Claims ledger must be a YAML list."], warnings, checkedCount: 0 };
  }

  if (claims.length === 0) {
    if (!allowEmptyLedger) {
      errors.push("Claims ledger is empty (0 entries).");
    } else if (minClaims > 0) {
      errors.push(`Claims ledger has 0 entries; expected at least ${minClaims}.`);
    } else {
      warnings.push("Claims ledger is initialized with 0 entries (launch target: 60+).");
    }
    return { ok: errors.length === 0, errors, warnings, checkedCount: 0 };
  }

  if (minClaims > 0 && claims.length < minClaims) {
    errors.push(`Claims ledger has ${claims.length} entries; expected at least ${minClaims}.`);
  }

  const seenIds = new Set();

  for (let idx = 0; idx < claims.length; idx += 1) {
    const entry = claims[idx];
    const label = typeof entry?.id === "string" && entry.id ? entry.id : `entry[${idx}]`;

    for (const field of REQUIRED_FIELDS) {
      if (!Object.prototype.hasOwnProperty.call(entry, field)) {
        errors.push(`${label}: missing required field "${field}".`);
      } else if (field !== "reviewed_by") {
        const val = entry[field];
        if (val === null || val === undefined || (typeof val === "string" && !val.trim())) {
          errors.push(`${label}: field "${field}" must not be empty.`);
        }
      }
    }

    if (typeof entry.id === "string" && entry.id.trim()) {
      if (seenIds.has(entry.id)) {
        errors.push(`${label}: duplicate id "${entry.id}".`);
      }
      seenIds.add(entry.id);
    }

    if (typeof entry.kind !== "string" || !VALID_KINDS.has(entry.kind)) {
      errors.push(
        `${label}: invalid kind "${entry.kind}" (expected fact | experience | estimate).`,
      );
    }

    if (
      typeof entry.tier !== "number" ||
      !Number.isInteger(entry.tier) ||
      entry.tier < 1 ||
      entry.tier > 4
    ) {
      errors.push(`${label}: tier must be an integer between 1 and 4 (got ${entry.tier}).`);
    } else if (entry.kind === "fact" && entry.tier !== 1 && entry.tier !== 2) {
      errors.push(`${label}: kind "fact" requires tier 1 or 2 (got tier ${entry.tier}).`);
    }

    if (typeof entry.source !== "number" || !Number.isInteger(entry.source) || entry.source < 1) {
      errors.push(`${label}: source must be a 1-based positive integer (got ${entry.source}).`);
    } else if (metaSourceCount !== null && entry.source > metaSourceCount) {
      errors.push(
        `${label}: source index ${entry.source} exceeds meta.ts sources length (${metaSourceCount}).`,
      );
    }

    if (typeof entry.quote !== "string" || !entry.quote.trim()) {
      errors.push(`${label}: quote must be a non-empty string.`);
    } else if (entry.kind === "fact") {
      const words = countWords(entry.quote);
      if (words > 25) {
        errors.push(`${label}: quote for kind "fact" has ${words} words (max 25).`);
      }
    }

    let validUrl = false;
    if (typeof entry.url === "string") {
      try {
        const parsed = new URL(entry.url);
        validUrl = parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        validUrl = false;
      }
    }
    if (!validUrl) {
      errors.push(`${label}: invalid url "${entry.url}".`);
    }

    if (!isValidIsoDate(entry.checked_at)) {
      errors.push(`${label}: invalid checked_at date "${entry.checked_at}" (expected YYYY-MM-DD).`);
    }

    if (typeof entry.claim === "string") {
      const banned = detectBannedClaimPattern(entry.claim);
      if (banned) {
        errors.push(`${label}: ${banned}`);
      }
    }

    if (validUrl && typeof entry.quote === "string" && entry.quote.trim()) {
      const cachePath = path.join(cacheDir, cacheFilenameForUrl(entry.url));
      const cachedRaw = readCacheFile(cachePath);
      if (cachedRaw === null) {
        errors.push(`${label}: missing cached page file "${cachePath}" for url ${entry.url}.`);
      } else {
        const body = stripCacheHeader(cachedRaw);
        const normalizedBody = normalizeForQuoteMatch(body);
        const normalizedQuote = normalizeForQuoteMatch(entry.quote);
        if (!normalizedBody.includes(normalizedQuote)) {
          errors.push(
            `${label}: quote not found verbatim in "${cachePath}" (note: Spanish accents and ñ are case/accent-sensitive).`,
          );
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    checkedCount: claims.length,
  };
}

function parseArgs(argv) {
  const options = {
    claimsPath: null,
    cacheDir: DEFAULT_CACHE_DIR,
    metaPath: null,
    strictCount: false,
    minClaims: 60,
    allowEmptyLedger: true,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--cache-dir") {
      options.cacheDir = argv[++i];
    } else if (arg === "--meta") {
      options.metaPath = argv[++i];
    } else if (arg === "--strict-count") {
      options.strictCount = true;
      options.allowEmptyLedger = false;
    } else if (arg === "--min-claims") {
      options.minClaims = Number.parseInt(argv[++i], 10);
    } else if (arg === "--allow-empty-ledger") {
      options.allowEmptyLedger = true;
    } else if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    } else if (!options.claimsPath) {
      options.claimsPath = arg;
    } else {
      throw new Error(`Unexpected positional argument: ${arg}`);
    }
  }

  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help || !options.claimsPath) {
    console.log(
      "Usage: node scripts/content/check-claims.mjs <claims.yaml> [--cache-dir .cache/claims] [--meta <meta.ts>] [--strict-count] [--min-claims 60] [--allow-empty-ledger]",
    );
    process.exitCode = options.help ? 0 : 1;
    return;
  }

  const yamlText = readFileSync(options.claimsPath, "utf8");
  const claims = parseClaimsYaml(yamlText);

  const metaPath = options.metaPath ?? path.join(path.dirname(options.claimsPath), "meta.ts");
  let metaSourceCount = null;
  if (existsSync(metaPath)) {
    metaSourceCount = extractMetaSourceCount(readFileSync(metaPath, "utf8"));
  } else {
    console.error(`Missing sibling meta.ts at "${metaPath}".`);
    process.exitCode = 1;
    return;
  }

  const result = validateClaims(claims, {
    cacheDir: options.cacheDir,
    metaSourceCount,
    allowEmptyLedger: options.allowEmptyLedger,
    minClaims: options.strictCount ? options.minClaims : 0,
  });

  for (const warn of result.warnings) {
    console.warn(`[warn] ${warn}`);
  }
  for (const err of result.errors) {
    console.error(`[error] ${err}`);
  }

  if (result.ok) {
    console.log(
      `[ok] Validated ${result.checkedCount} claim(s) against ${metaSourceCount} meta.ts sources.`,
    );
  } else {
    console.error(`[fail] ${result.errors.length} validation error(s) found.`);
    process.exitCode = 1;
  }
}

const isEntrypoint =
  Boolean(process.argv[1]) &&
  path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1]);

if (isEntrypoint) {
  main();
}
