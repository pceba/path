#!/usr/bin/env node
/**
 * Weekly Data Round verifier for Path official content sources.
 * Read-only: fetches official source URLs politely, compares normalized text hashes against
 * `.cache/rounds/<sha256>.json`, scans for explicit date/window hints, and writes a Markdown
 * review report for manual approval. NEVER mutates YAML or MDX files.
 *
 * Zero external dependencies (Node built-ins + sibling ./fetch-page.mjs only).
 *
 * Usage:
 *   node scripts/content/weekly-data-round.mjs [--dry-run] [--limit N] [--output <path>]
 *
 * Options:
 *   --dry-run          List collected URLs without making network requests
 *   --limit <n>        Check at most N targets
 *   --output <path>    Write Markdown report to <path> (defaults to stdout)
 *   --cache-dir <dir>  Cache directory (default: .cache/rounds)
 *   --delay-ms <ms>    Polite delay between same-host requests in ms (default: 1500)
 *   --timeout-ms <ms>  Per-request HTTP timeout in ms (default: 10000)
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { extractVisibleText, isAllowedByRobots, isLoginUrl } from "./fetch-page.mjs";

export const USER_AGENT = "PathBot-Verify/1.0";
export const DEFAULT_CACHE_DIR = ".cache/rounds";
export const DEFAULT_TIMEOUT_MS = 10_000;
export const DEFAULT_SAME_HOST_DELAY_MS = 1_500;

const DEFAULT_SOURCE_PATHS = {
  programas: "content/calendario/programas.yaml",
  eventos: "content/eventos/eventos.yaml",
  consultoriaMeta: "content/industrias/consultoria/meta.ts",
};

const WINDOW_KEYWORD_RE =
  /(?:^|[^\p{L}])(plazos?|fechas?|deadlines?|opens?|opening|abren?|abiert[oa]s?|apertura|cierran?|cierre|closes?|closing|convocatorias?|aplicar|aplica|apply|applications?|solicitud(?:es)?|inscripci[oó]n(?:es)?|ventanas?|edici[oó]n|edition)(?=$|[^\p{L}])/giu;

const DATE_TOKEN_RES = [
  /\b(?:\d{1,2}[/-]\d{1,2}[/-]20[23]\d|20[23]\d-\d{2}-\d{2})\b/gi,
  /\b(202[6-9]|203\d)\b/g,
  /(?:^|[^\p{L}])(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?=$|[^\p{L}])/giu,
  /(?:^|[^\p{L}])(january|february|march|april|june|july|august|september|october|november|december)(?=$|[^\p{L}])/giu,
  /\b(?:\d{1,2}(?:st|nd|rd|th)?\s+may|may\s+\d{1,2}(?:st|nd|rd|th)?|may,?\s+20[23]\d|in\s+may)\b/gi,
  /\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\.?|(?:jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\.?\s+(?:\d{1,2}(?:st|nd|rd|th)?|20[23]\d))\b/gi,
];

const COPYRIGHT_STRIP_RE =
  /(?:©|&copy;|copyright|all rights reserved|todos los derechos reservados)[^.\n]{0,60}/gi;

const CHALLENGE_PATTERNS = [
  /cdn-cgi\/challenge-platform/i,
  /id=["']?cf-browser-verification["']?/i,
  /<title>\s*Just a moment\.\.\.\s*<\/title>/i,
  /<title>\s*Attention Required!\s*\|\s*Cloudflare\s*<\/title>/i,
  /Checking if the site connection is secure/i,
  /Enable JavaScript and cookies to continue/i,
  /Verify you are human/i,
];

/**
 * Compute ISO week string (`YYYY-WW`) in UTC for report headers and filenames.
 * @param {Date} [date]
 * @returns {string}
 */
export function isoWeekString(date = new Date()) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-${String(weekNo).padStart(2, "0")}`;
}

/**
 * Deterministic cache filename (`<sha256>.json`) for a URL.
 * @param {string} url
 * @returns {string}
 */
export function roundCacheFilenameForUrl(url) {
  const hash = createHash("sha256").update(String(url).trim()).digest("hex");
  return `${hash}.json`;
}

/**
 * Normalize whitespace and compute SHA-256 hex digest for change detection.
 * @param {string} visibleText
 * @returns {string}
 */
export function hashNormalizedText(visibleText) {
  const normalized = String(visibleText ?? "")
    .replace(/\s+/g, " ")
    .trim();
  return createHash("sha256").update(normalized).digest("hex");
}

function stripYamlComment(raw) {
  let quote = null;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (quote === "'") {
      if (ch === "'" && raw[i + 1] === "'") i += 1;
      else if (ch === "'") quote = null;
      continue;
    }
    if (quote === '"') {
      if (ch === "\\") i += 1;
      else if (ch === '"') quote = null;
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

function parseYamlScalar(raw) {
  const v = stripYamlComment(raw).trim();
  if (v === "" || v === "null" || v === "~") return null;
  if (v.startsWith('"') && v.endsWith('"') && v.length >= 2) {
    try {
      const parsed = JSON.parse(v);
      if (typeof parsed === "string") return parsed;
    } catch {
      /* fall through */
    }
    return v.slice(1, -1);
  }
  if (v.startsWith("'") && v.endsWith("'") && v.length >= 2) {
    return v.slice(1, -1).replace(/''/g, "'");
  }
  return v;
}

/**
 * Minimal restricted YAML parser for flat lists of scalars or flat maps
 * (matches `content/calendario/programas.yaml` and `content/eventos/eventos.yaml`).
 * @param {string} text
 * @returns {Record<string, unknown>}
 */
export function parseRestrictedYaml(text) {
  const root = {};
  let listKey = null;
  let currentRow = null;

  for (const full of String(text).split(/\r?\n/)) {
    const cleaned = stripYamlComment(full);
    if (!cleaned.trim()) continue;

    const top = /^([a-z_]+):(.*)$/.exec(cleaned);
    if (top) {
      currentRow = null;
      const rest = top[2].trim();
      if (rest === "") {
        listKey = top[1];
        root[listKey] = [];
      } else {
        listKey = null;
        root[top[1]] = parseYamlScalar(rest);
      }
      continue;
    }

    if (!listKey) continue;
    const list = root[listKey];
    const item = /^ {2}- (.*)$/.exec(cleaned);
    if (item) {
      const kv = /^([a-z_]+):(.*)$/.exec(item[1]);
      if (kv) {
        currentRow = {};
        currentRow[kv[1]] = parseYamlScalar(kv[2]);
        list.push(currentRow);
      } else {
        currentRow = null;
        list.push(parseYamlScalar(item[1]));
      }
      continue;
    }

    const cont = /^ {4}([a-z_]+):(.*)$/.exec(cleaned);
    if (cont && currentRow) {
      currentRow[cont[1]] = parseYamlScalar(cont[2]);
    }
  }

  return root;
}

function decodeJsStringLiteral(literal) {
  const quote = literal[0];
  const inner = literal.slice(1, -1);
  if (quote === '"') {
    try {
      return JSON.parse(literal);
    } catch {
      /* fall through */
    }
  }
  let out = "";
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (ch === "\\" && i + 1 < inner.length) {
      const next = inner[i + 1];
      i += 1;
      if (next === "n") out += "\n";
      else if (next === "t") out += "\t";
      else if (next === "r") out += "\r";
      else out += next;
    } else {
      out += ch;
    }
  }
  return out;
}

/**
 * Extract `{ url, title, publisher }` entries from `export const sources = [ ... ]` in a meta.ts file.
 * @param {string} metaTsText
 * @returns {{ url: string, title: string | null, publisher: string | null }[]}
 */
export function extractSourcesFromMetaTs(metaTsText) {
  const match = String(metaTsText).match(/export\s+const\s+sources\b[^=]*=\s*\[/);
  if (!match || match.index === undefined) return [];

  let i = match.index + match[0].length;
  let arrayDepth = 1;
  let braceDepth = 0;
  let state = "code";
  let objStart = -1;
  const objectBlocks = [];

  while (i < metaTsText.length && arrayDepth > 0) {
    const ch = metaTsText[i];
    const next = metaTsText[i + 1];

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
      if (arrayDepth === 1 && braceDepth === 0) objStart = i;
      braceDepth += 1;
    } else if (ch === "}") {
      braceDepth = Math.max(0, braceDepth - 1);
      if (arrayDepth === 1 && braceDepth === 0 && objStart !== -1) {
        objectBlocks.push(metaTsText.slice(objStart, i + 1));
        objStart = -1;
      }
    }
    i += 1;
  }

  const readField = (block, field) => {
    const re = new RegExp(`\\b${field}\\s*:\\s*("(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*')`, "m");
    const m = re.exec(block);
    return m ? decodeJsStringLiteral(m[1]) : null;
  };

  const results = [];
  for (const block of objectBlocks) {
    const url = readField(block, "url");
    if (!url || !/^https?:\/\//i.test(url.trim())) continue;
    results.push({
      url: url.trim(),
      title: readField(block, "title"),
      publisher: readField(block, "publisher"),
    });
  }
  return results;
}

/**
 * Collect unique official source URLs and labels from:
 * - `content/calendario/programas.yaml` (`source_url`)
 * - `content/eventos/eventos.yaml` (`source_url` / `url`)
 * - `content/industrias/consultoria/meta.ts` (`sources[].url`)
 *
 * @param {{
 *   rootDir?: string,
 *   programasPath?: string,
 *   eventosPath?: string,
 *   consultoriaMetaPath?: string,
 *   programasText?: string,
 *   eventosText?: string,
 *   consultoriaMetaText?: string,
 * }} [options]
 * @returns {{ url: string, label: string, labels: string[], files: string[] }[]}
 */
export function collectTargets(options = {}) {
  const rootDir = options.rootDir ?? process.cwd();
  const byUrl = new Map();

  const register = (rawUrl, label, sourceFile) => {
    if (typeof rawUrl !== "string") return;
    const url = rawUrl.trim();
    if (!/^https?:\/\//i.test(url)) return;
    const cleanLabel = String(label ?? "").trim() || url;
    const existing = byUrl.get(url);
    if (existing) {
      if (!existing.labels.includes(cleanLabel)) existing.labels.push(cleanLabel);
      if (!existing.files.includes(sourceFile)) existing.files.push(sourceFile);
      existing.label = existing.labels.join(" / ");
    } else {
      byUrl.set(url, {
        url,
        label: cleanLabel,
        labels: [cleanLabel],
        files: [sourceFile],
      });
    }
  };

  const readOptional = (inlineText, customPath, defaultRel) => {
    if (typeof inlineText === "string") {
      return { text: inlineText, label: customPath ?? defaultRel };
    }
    const full = customPath ? path.resolve(rootDir, customPath) : path.join(rootDir, defaultRel);
    if (!existsSync(full)) return null;
    const rel = path.relative(rootDir, full).replaceAll("\\", "/") || defaultRel;
    return { text: readFileSync(full, "utf8"), label: rel };
  };

  const programas = readOptional(
    options.programasText,
    options.programasPath,
    DEFAULT_SOURCE_PATHS.programas,
  );
  if (programas) {
    const parsed = parseRestrictedYaml(programas.text);
    const rows = Array.isArray(parsed.programmes) ? parsed.programmes : [];
    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      const url = row.source_url ?? row.url;
      const firm = row.firm ?? "";
      const prog = row.programme ? ` (${row.programme})` : "";
      register(url, `${firm}${prog}`.trim() || url, programas.label);
    }
    const topSources = Array.isArray(parsed.sources) ? parsed.sources : [];
    for (const srcUrl of topSources) {
      if (typeof srcUrl === "string" && !byUrl.has(srcUrl.trim())) {
        register(srcUrl, srcUrl, programas.label);
      }
    }
  }

  const eventos = readOptional(
    options.eventosText,
    options.eventosPath,
    DEFAULT_SOURCE_PATHS.eventos,
  );
  if (eventos) {
    const parsed = parseRestrictedYaml(eventos.text);
    const rows = Array.isArray(parsed.events) ? parsed.events : [];
    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      const url = row.source_url ?? row.url;
      const name = row.name ?? row.id ?? url;
      register(url, name, eventos.label);
    }
  }

  const consultoriaMeta = readOptional(
    options.consultoriaMetaText,
    options.consultoriaMetaPath,
    DEFAULT_SOURCE_PATHS.consultoriaMeta,
  );
  if (consultoriaMeta) {
    const entries = extractSourcesFromMetaTs(consultoriaMeta.text);
    for (const entry of entries) {
      const label =
        entry.publisher && entry.title
          ? `${entry.publisher}: ${entry.title}`
          : (entry.title ?? entry.publisher ?? entry.url);
      register(entry.url, label, consultoriaMeta.label);
    }
  }

  return [...byUrl.values()];
}

function collectMatchSpans(text, regex) {
  const spans = [];
  const re = new RegExp(regex.source, regex.flags);
  let m;
  while ((m = re.exec(text)) !== null) {
    spans.push({ start: m.index, end: m.index + m[0].length });
    if (m[0].length === 0) re.lastIndex += 1;
  }
  return spans;
}

/**
 * Scan visible text for explicit date/window hints near deadline/opening keywords.
 * Ignores bare copyright years and returns concise deduplicated snippets.
 *
 * @param {string} visibleText
 * @param {{ maxHints?: number, proximityChars?: number, maxSnippetChars?: number }} [options]
 * @returns {string[]}
 */
export function detectDateHints(visibleText, options = {}) {
  const maxHints = options.maxHints ?? 5;
  const proximityChars = options.proximityChars ?? 120;
  const maxSnippetChars = options.maxSnippetChars ?? 160;
  if (!visibleText) return [];

  const chunks = String(visibleText)
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((chunk) => chunk.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const hints = [];
  const seen = new Set();

  for (const chunk of chunks) {
    if (hints.length >= maxHints) break;
    const sanitized = chunk.replace(COPYRIGHT_STRIP_RE, " ").replace(/\s+/g, " ").trim();
    if (!sanitized) continue;

    const keywordSpans = collectMatchSpans(sanitized, WINDOW_KEYWORD_RE);
    if (keywordSpans.length === 0) continue;

    const dateSpans = [];
    for (const re of DATE_TOKEN_RES) {
      dateSpans.push(...collectMatchSpans(sanitized, re));
    }
    if (dateSpans.length === 0) continue;

    let bestPair = null;
    let bestDist = Infinity;
    for (const kw of keywordSpans) {
      for (const dt of dateSpans) {
        const dist =
          kw.end < dt.start ? dt.start - kw.end : dt.end < kw.start ? kw.start - dt.end : 0;
        if (dist <= proximityChars && dist < bestDist) {
          bestDist = dist;
          bestPair = { start: Math.min(kw.start, dt.start), end: Math.max(kw.end, dt.end) };
        }
      }
    }

    if (!bestPair) continue;

    let snippet = sanitized;
    if (snippet.length > maxSnippetChars) {
      const center = Math.floor((bestPair.start + bestPair.end) / 2);
      const half = Math.floor(maxSnippetChars / 2);
      let sliceStart = Math.max(0, center - half);
      let sliceEnd = Math.min(sanitized.length, sliceStart + maxSnippetChars);
      sliceStart = Math.max(0, sliceEnd - maxSnippetChars);
      snippet = sanitized.slice(sliceStart, sliceEnd).trim();
      if (sliceStart > 0) snippet = `...${snippet}`;
      if (sliceEnd < sanitized.length) snippet = `${snippet}...`;
    }

    const key = snippet.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      hints.push(snippet);
    }
  }

  return hints;
}

/**
 * Detect Cloudflare or anti-bot challenge responses from headers or HTML body.
 * @param {{ status?: number, headers?: { get?: (k: string) => string | null } | Record<string, string>, text?: string }} res
 * @returns {boolean}
 */
export function isChallengeResponse(res) {
  if (!res) return false;
  const getHeader = (name) => {
    if (!res.headers) return "";
    if (typeof res.headers.get === "function") return res.headers.get(name) ?? "";
    const lower = name.toLowerCase();
    for (const [k, v] of Object.entries(res.headers)) {
      if (k.toLowerCase() === lower) return String(v ?? "");
    }
    return "";
  };

  if (/challenge/i.test(getHeader("cf-mitigated"))) return true;
  const body = String(res.text ?? "");
  return CHALLENGE_PATTERNS.some((pattern) => pattern.test(body));
}

function defaultSleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readHeader(headers, name) {
  if (!headers) return "";
  if (typeof headers.get === "function") return headers.get(name) ?? "";
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) return String(v ?? "");
  }
  return "";
}

async function fetchWithTimeout(fetchImpl, url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1",
      },
      redirect: "follow",
      signal: controller.signal,
    });
    const text = typeof response.text === "function" ? await response.text() : "";
    return {
      status: response.status,
      ok: Boolean(response.ok ?? (response.status >= 200 && response.status < 300)),
      headers: response.headers,
      contentType: readHeader(response.headers, "content-type"),
      text,
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Execute a polite weekly data round over `targets`.
 * Never modifies content files; optionally reads/writes `.cache/rounds/<sha256>.json`.
 *
 * @param {{ url: string, label: string, labels?: string[], files?: string[] }[]} targets
 * @param {{
 *   fetchImpl?: typeof fetch,
 *   cacheDir?: string,
 *   dryRun?: boolean,
 *   limit?: number | null,
 *   sameHostDelayMs?: number,
 *   timeoutMs?: number,
 *   sleep?: (ms: number) => Promise<void>,
 *   now?: () => Date,
 *   writeCache?: boolean,
 * }} [options]
 */
export async function runRound(targets, options = {}) {
  const {
    fetchImpl = globalThis.fetch,
    cacheDir = DEFAULT_CACHE_DIR,
    dryRun = false,
    limit = null,
    sameHostDelayMs = DEFAULT_SAME_HOST_DELAY_MS,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    sleep = defaultSleep,
    now = () => new Date(),
    writeCache = true,
  } = options;

  const selected =
    typeof limit === "number" && Number.isFinite(limit) && limit > 0
      ? targets.slice(0, Math.floor(limit))
      : [...targets];

  const startedAt = now();
  const counts = {
    "date-hint": 0,
    changed: 0,
    broken: 0,
    manual: 0,
    ok: 0,
    "dry-run": 0,
  };

  if (dryRun) {
    const results = selected.map((target) => ({
      url: target.url,
      label: target.label,
      labels: target.labels ?? [target.label],
      files: target.files ?? [],
      status: "dry-run",
      httpStatus: null,
      changed: false,
      hints: [],
      note: "Dry run (network skipped)",
    }));
    counts["dry-run"] = results.length;
    return {
      generatedAt: startedAt.toISOString(),
      week: isoWeekString(startedAt),
      dryRun: true,
      total: results.length,
      counts,
      results,
    };
  }

  if (writeCache) {
    await mkdir(cacheDir, { recursive: true });
  }

  /** @type {Map<string, { ok: boolean, text: string, reason?: string }>} */
  const robotsCache = new Map();
  /** @type {Map<string, number>} */
  const lastRequestByHost = new Map();

  async function waitForHost(host) {
    const prevTs = lastRequestByHost.get(host);
    const currentTs = now().getTime();
    if (prevTs !== undefined && sameHostDelayMs > 0) {
      const elapsed = currentTs - prevTs;
      if (elapsed < sameHostDelayMs) {
        await sleep(sameHostDelayMs - elapsed);
      }
    }
    lastRequestByHost.set(host, now().getTime());
  }

  const results = [];

  for (const target of selected) {
    const base = {
      url: target.url,
      label: target.label,
      labels: target.labels ?? [target.label],
      files: target.files ?? [],
      httpStatus: null,
      changed: false,
      hints: [],
      note: "",
    };

    if (isLoginUrl(target.url)) {
      counts.manual += 1;
      results.push({ ...base, status: "manual", note: "Login or non-HTTP(S) URL" });
      continue;
    }

    const parsed = new URL(target.url);
    const host = parsed.host.toLowerCase();

    if (!robotsCache.has(parsed.origin)) {
      await waitForHost(host);
      try {
        const robotsRes = await fetchWithTimeout(
          fetchImpl,
          `${parsed.origin}/robots.txt`,
          timeoutMs,
        );
        if (robotsRes.status === 404 || robotsRes.status === 410) {
          robotsCache.set(parsed.origin, { ok: true, text: "" });
        } else if (
          robotsRes.status === 403 ||
          robotsRes.status === 429 ||
          isChallengeResponse(robotsRes)
        ) {
          robotsCache.set(parsed.origin, {
            ok: false,
            text: "",
            reason: `robots.txt returned HTTP ${robotsRes.status}`,
          });
        } else if (robotsRes.ok) {
          robotsCache.set(parsed.origin, { ok: true, text: robotsRes.text });
        } else {
          robotsCache.set(parsed.origin, {
            ok: false,
            text: "",
            reason: `robots.txt returned HTTP ${robotsRes.status}`,
          });
        }
      } catch (err) {
        robotsCache.set(parsed.origin, {
          ok: false,
          text: "",
          reason: `robots.txt unreachable (${err?.name === "AbortError" ? "timeout" : (err?.message ?? "network error")})`,
        });
      }
    }

    const robotsState = robotsCache.get(parsed.origin);
    if (!robotsState.ok) {
      counts.manual += 1;
      results.push({ ...base, status: "manual", note: robotsState.reason });
      continue;
    }

    const pathWithQuery = `${parsed.pathname}${parsed.search}`;
    if (!isAllowedByRobots(robotsState.text, pathWithQuery, USER_AGENT)) {
      counts.manual += 1;
      results.push({ ...base, status: "manual", note: "Disallowed by robots.txt" });
      continue;
    }

    await waitForHost(host);

    let pageRes;
    try {
      pageRes = await fetchWithTimeout(fetchImpl, target.url, timeoutMs);
    } catch (err) {
      counts.broken += 1;
      const reason =
        err?.name === "AbortError"
          ? `Request timeout after ${timeoutMs}ms`
          : `Network error: ${err?.message ?? "unknown error"}`;
      results.push({ ...base, status: "broken", note: reason });
      continue;
    }

    if (pageRes.status === 403 || pageRes.status === 429) {
      counts.manual += 1;
      results.push({
        ...base,
        status: "manual",
        httpStatus: pageRes.status,
        note: `HTTP ${pageRes.status} (access restricted / rate limited)`,
      });
      continue;
    }

    if (isChallengeResponse(pageRes)) {
      counts.manual += 1;
      results.push({
        ...base,
        status: "manual",
        httpStatus: pageRes.status,
        note: `Cloudflare or anti-bot challenge (HTTP ${pageRes.status})`,
      });
      continue;
    }

    if (pageRes.status >= 400) {
      counts.broken += 1;
      results.push({
        ...base,
        status: "broken",
        httpStatus: pageRes.status,
        note: `HTTP ${pageRes.status}`,
      });
      continue;
    }

    if (
      /application\/pdf/i.test(pageRes.contentType) ||
      parsed.pathname.toLowerCase().endsWith(".pdf")
    ) {
      counts.manual += 1;
      results.push({
        ...base,
        status: "manual",
        httpStatus: pageRes.status,
        note: "PDF requires manual check",
      });
      continue;
    }

    const visibleText = extractVisibleText(pageRes.text);
    const textHash = hashNormalizedText(visibleText);
    const cachePath = path.join(cacheDir, roundCacheFilenameForUrl(target.url));

    let previous = null;
    if (existsSync(cachePath)) {
      try {
        previous = JSON.parse(await readFile(cachePath, "utf8"));
      } catch {
        previous = null;
      }
    }

    const changed = Boolean(
      previous && typeof previous.textHash === "string" && previous.textHash !== textHash,
    );
    const hints = detectDateHints(visibleText);

    let status = "ok";
    let note = previous ? "Unchanged" : "Baseline recorded";
    if (hints.length > 0) {
      status = "date-hint";
      note = changed
        ? `${hints.length} date hint(s) found (content changed)`
        : `${hints.length} date hint(s) found`;
    } else if (changed) {
      status = "changed";
      note = "Normalized text hash changed";
    }

    if (writeCache) {
      const cacheRecord = {
        url: target.url,
        checkedAt: now().toISOString(),
        httpStatus: pageRes.status,
        textHash,
        textLength: visibleText.length,
        hints,
      };
      await writeFile(cachePath, `${JSON.stringify(cacheRecord, null, 2)}\n`, "utf8");
    }

    counts[status] += 1;
    results.push({
      ...base,
      status,
      httpStatus: pageRes.status,
      changed,
      hints,
      note,
    });
  }

  return {
    generatedAt: startedAt.toISOString(),
    week: isoWeekString(startedAt),
    dryRun: false,
    total: results.length,
    counts,
    results,
  };
}

function escapeCell(value) {
  return String(value ?? "")
    .replaceAll("|", "\\|")
    .replace(/\r?\n/g, " ")
    .trim();
}

/**
 * Format a weekly data round result into a concise, human-scannable Markdown review report.
 * @param {Awaited<ReturnType<typeof runRound>>} round
 * @returns {string}
 */
export function formatReport(round) {
  const lines = [];
  lines.push(`# Weekly Data Round (${round.week})`);
  lines.push("");
  lines.push(`- Generated: ${round.generatedAt}`);
  lines.push(`- Mode: ${round.dryRun ? "dry-run (no network requests)" : "live"}`);
  lines.push(`- Targets checked: ${round.total}`);
  lines.push(
    "- Policy: read-only check. No YAML or MDX files were modified; Pablo reviews and approves every change manually.",
  );
  lines.push("");
  lines.push("## Summary");
  lines.push("");
  lines.push("| Status | Count | Meaning |");
  lines.push("| --- | ---: | --- |");

  if (round.dryRun) {
    lines.push(`| \`dry-run\` | ${round.counts["dry-run"] ?? 0} | Listed without network fetch |`);
  } else {
    lines.push(
      `| \`date-hint\` | ${round.counts["date-hint"] ?? 0} | Explicit date/window hint found near deadline/opening keywords |`,
    );
    lines.push(
      `| \`changed\` | ${round.counts.changed ?? 0} | Normalized text hash changed since previous round |`,
    );
    lines.push(
      `| \`broken\` | ${round.counts.broken ?? 0} | HTTP >= 400 (other than 403/429) or network/timeout error |`,
    );
    lines.push(
      `| \`manual\` | ${round.counts.manual ?? 0} | Robots disallowed, HTTP 403/429, PDF, login URL, or anti-bot challenge |`,
    );
    lines.push(
      `| \`ok\` | ${round.counts.ok ?? 0} | Reachable and unchanged with no new date hints |`,
    );
  }

  lines.push("");
  lines.push("## Action Items for Pablo");
  lines.push("");

  const dateHints = round.results.filter((r) => r.status === "date-hint");
  const changed = round.results.filter((r) => r.status === "changed");
  const broken = round.results.filter((r) => r.status === "broken");
  const manual = round.results.filter((r) => r.status === "manual");

  if (
    round.dryRun ||
    (dateHints.length === 0 && changed.length === 0 && broken.length === 0 && manual.length === 0)
  ) {
    lines.push(
      round.dryRun
        ? "Dry run only: run without `--dry-run` to fetch pages and generate review items."
        : "No action items this round.",
    );
    lines.push("");
  } else {
    if (dateHints.length > 0) {
      lines.push("### Date Hints (verify official dates before editing YAML/MDX)");
      lines.push("");
      for (const r of dateHints) {
        const files = r.files.length > 0 ? ` (${r.files.join(", ")})` : "";
        lines.push(`- [ ] **${escapeCell(r.label)}** ${r.url}${files}`);
        for (const h of r.hints) {
          lines.push(`  - Hint: "${escapeCell(h)}"`);
        }
      }
      lines.push("");
    }

    if (changed.length > 0) {
      lines.push("### Changed Pages (review content updates)");
      lines.push("");
      for (const r of changed) {
        const files = r.files.length > 0 ? ` (${r.files.join(", ")})` : "";
        lines.push(`- [ ] **${escapeCell(r.label)}** ${r.url}${files} - ${escapeCell(r.note)}`);
      }
      lines.push("");
    }

    if (broken.length > 0) {
      lines.push("### Broken Links (check or replace official URL)");
      lines.push("");
      for (const r of broken) {
        const files = r.files.length > 0 ? ` (${r.files.join(", ")})` : "";
        lines.push(`- [ ] **${escapeCell(r.label)}** ${r.url}${files} - ${escapeCell(r.note)}`);
      }
      lines.push("");
    }

    if (manual.length > 0) {
      lines.push("### Manual Checks Needed (blocked, robots.txt, or PDF)");
      lines.push("");
      for (const r of manual) {
        const files = r.files.length > 0 ? ` (${r.files.join(", ")})` : "";
        lines.push(`- [ ] **${escapeCell(r.label)}** ${r.url}${files} - ${escapeCell(r.note)}`);
      }
      lines.push("");
    }
  }

  lines.push("## All Targets");
  lines.push("");
  lines.push("| Status | Label | Sources | HTTP | Notes | URL |");
  lines.push("| --- | --- | --- | ---: | --- | --- |");
  for (const r of round.results) {
    const http = r.httpStatus === null ? "-" : String(r.httpStatus);
    const sources = r.files.join(", ");
    lines.push(
      `| \`${r.status}\` | ${escapeCell(r.label)} | ${escapeCell(sources)} | ${http} | ${escapeCell(r.note)} | ${escapeCell(r.url)} |`,
    );
  }
  lines.push("");

  return lines.join("\n");
}

/**
 * Parse CLI arguments.
 * @param {string[]} argv
 */
export function parseArgs(argv) {
  const options = {
    dryRun: false,
    limit: null,
    output: null,
    cacheDir: DEFAULT_CACHE_DIR,
    sameHostDelayMs: DEFAULT_SAME_HOST_DELAY_MS,
    timeoutMs: DEFAULT_TIMEOUT_MS,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--limit") {
      const raw = argv[++i];
      const n = Number.parseInt(raw, 10);
      if (!Number.isFinite(n) || n <= 0) {
        throw new Error(`Invalid --limit value: ${raw}`);
      }
      options.limit = n;
    } else if (arg === "--output") {
      const out = argv[++i];
      if (!out) throw new Error("Missing value for --output");
      options.output = out;
    } else if (arg === "--cache-dir") {
      const dir = argv[++i];
      if (!dir) throw new Error("Missing value for --cache-dir");
      options.cacheDir = dir;
    } else if (arg === "--delay-ms") {
      const raw = argv[++i];
      const n = Number.parseInt(raw, 10);
      if (!Number.isFinite(n) || n < 0) throw new Error(`Invalid --delay-ms value: ${raw}`);
      options.sameHostDelayMs = n;
    } else if (arg === "--timeout-ms") {
      const raw = argv[++i];
      const n = Number.parseInt(raw, 10);
      if (!Number.isFinite(n) || n <= 0) throw new Error(`Invalid --timeout-ms value: ${raw}`);
      options.timeoutMs = n;
    } else if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(
      "Usage: node scripts/content/weekly-data-round.mjs [--dry-run] [--limit N] [--output <path>] [--cache-dir .cache/rounds] [--delay-ms 1500] [--timeout-ms 10000]",
    );
    return;
  }

  const targets = collectTargets();
  const round = await runRound(targets, {
    cacheDir: options.cacheDir,
    dryRun: options.dryRun,
    limit: options.limit,
    sameHostDelayMs: options.sameHostDelayMs,
    timeoutMs: options.timeoutMs,
  });
  const markdown = formatReport(round);

  if (options.output) {
    const outPath = path.resolve(options.output);
    await mkdir(path.dirname(outPath), { recursive: true });
    await writeFile(outPath, markdown, "utf8");
    console.error(`[weekly-data-round] Wrote report (${round.total} targets) -> ${options.output}`);
  } else {
    process.stdout.write(markdown);
  }
}

const isEntrypoint =
  Boolean(process.argv[1]) &&
  path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1]);

if (isEntrypoint) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
