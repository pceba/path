#!/usr/bin/env node
/**
 * Polite page fetcher for the Path claims ledger.
 * Zero external dependencies (Node built-ins only).
 *
 * Usage:
 *   node scripts/content/fetch-page.mjs <url> [url2 ...]
 *   node scripts/content/fetch-page.mjs --from-leads docs/research/consultoria/leads.md
 *
 * Options:
 *   --from-leads <path>  Read candidate URLs from a leads.md markdown table (skips status `manual`)
 *   --cache-dir <dir>    Cache directory (default: .cache/claims)
 *   --delay-ms <ms>      Delay between HTTP requests in ms (default: 5000)
 *   --max-pages <n>      Hard cap on pages in cache/batch (default: 60)
 *   --force              Re-fetch even if already present in cache
 */

import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_CACHE_DIR = ".cache/claims";
const DEFAULT_DELAY_MS = 5000;
const DEFAULT_MAX_PAGES = 60;
const USER_AGENT = "PathContentVerifier/1.0 (+https://github.com/path-es/path)";

/**
 * Compute deterministic cache filename (`<sha256>.txt`) for a URL.
 * @param {string} url
 * @returns {string}
 */
export function cacheFilenameForUrl(url) {
  const hash = createHash("sha256").update(String(url).trim()).digest("hex");
  return `${hash}.txt`;
}

/**
 * Reject URLs that look like login, authentication, or account-gated endpoints.
 * @param {string} rawUrl
 * @returns {boolean}
 */
export function isLoginUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return true;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return true;
  }
  const pathname = parsed.pathname.toLowerCase();
  const segments = pathname.split("/").filter(Boolean);
  const blockedSegments = new Set([
    "login",
    "log-in",
    "signin",
    "sign-in",
    "sign_in",
    "auth",
    "authenticate",
    "oauth",
    "oauth2",
    "sso",
    "wp-login",
    "wp-login.php",
    "myaccount",
    "my-account",
  ]);
  if (segments.some((seg) => blockedSegments.has(seg))) {
    return true;
  }
  if (/\/(account\/login|users\/sign_in|session\/new)\b/i.test(pathname)) {
    return true;
  }
  return false;
}

function robotsRuleToRegex(pattern) {
  const hasEndAnchor = pattern.endsWith("$");
  const core = hasEndAnchor ? pattern.slice(0, -1) : pattern;
  const escaped = core
    .split("*")
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join(".*");
  return new RegExp(`^${escaped}${hasEndAnchor ? "$" : ""}`);
}

/**
 * Parse robots.txt and determine whether `pathWithQuery` is allowed for `userAgent`.
 * Supports `User-agent`, `Disallow`, `Allow`, comments, `*` wildcards, and `$` end anchors.
 * Longest matching rule wins; on equal length `Allow` takes precedence over `Disallow`.
 * @param {string} robotsTxt
 * @param {string} pathWithQuery
 * @param {string} [userAgent="*"]
 * @returns {boolean}
 */
export function isAllowedByRobots(robotsTxt, pathWithQuery, userAgent = "*") {
  if (!robotsTxt || !robotsTxt.trim()) return true;

  const targetPath = pathWithQuery.startsWith("/") ? pathWithQuery : `/${pathWithQuery}`;
  const uaLower = userAgent.toLowerCase();

  /** @type {{ agents: string[], rules: { type: "allow" | "disallow", pattern: string }[] }[]} */
  const groups = [];
  let currentGroup = null;
  let seenRuleInGroup = false;

  for (const rawLine of robotsTxt.split(/\r?\n/)) {
    const commentIndex = rawLine.indexOf("#");
    const line = (commentIndex >= 0 ? rawLine.slice(0, commentIndex) : rawLine).trim();
    if (!line) continue;

    const colonIndex = line.indexOf(":");
    if (colonIndex === -1) continue;

    const field = line.slice(0, colonIndex).trim().toLowerCase();
    const value = line.slice(colonIndex + 1).trim();

    if (field === "user-agent") {
      if (!currentGroup || seenRuleInGroup) {
        currentGroup = { agents: [], rules: [] };
        groups.push(currentGroup);
        seenRuleInGroup = false;
      }
      if (value) currentGroup.agents.push(value.toLowerCase());
    } else if (field === "disallow" || field === "allow") {
      if (!currentGroup) continue;
      seenRuleInGroup = true;
      if (!value) continue; // Empty Disallow means allow all.
      currentGroup.rules.push({ type: field, pattern: value });
    }
  }

  const specificMatches =
    uaLower !== "*"
      ? groups.filter((g) => g.agents.some((a) => a !== "*" && uaLower.includes(a)))
      : [];
  const activeGroups =
    specificMatches.length > 0 ? specificMatches : groups.filter((g) => g.agents.includes("*"));

  if (activeGroups.length === 0) return true;

  let bestRule = null;
  let bestLength = -1;

  for (const group of activeGroups) {
    for (const rule of group.rules) {
      const regex = robotsRuleToRegex(rule.pattern);
      if (!regex.test(targetPath)) continue;
      const len = rule.pattern.length;
      if (
        len > bestLength ||
        (len === bestLength && rule.type === "allow" && bestRule?.type === "disallow")
      ) {
        bestLength = len;
        bestRule = rule;
      }
    }
  }

  if (!bestRule) return true;
  return bestRule.type === "allow";
}

const NAMED_ENTITIES = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  laquo: "«",
  raquo: "»",
  ldquo: "“",
  rdquo: "”",
  lsquo: "‘",
  rsquo: "’",
  ndash: "-",
  mdash: "—",
  euro: "€",
  aacute: "á",
  eacute: "é",
  iacute: "í",
  oacute: "ó",
  uacute: "ú",
  uuml: "ü",
  ntilde: "ñ",
  Aacute: "Á",
  Eacute: "É",
  Iacute: "Í",
  Oacute: "Ó",
  Uacute: "Ú",
  Uuml: "Ü",
  Ntilde: "Ñ",
  iquest: "¿",
  iexcl: "¡",
};

function decodeHtmlEntities(text) {
  return text.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, entity) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : full;
    }
    if (entity.startsWith("#")) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : full;
    }
    return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, entity)
      ? NAMED_ENTITIES[entity]
      : full;
  });
}

/**
 * Strip scripts, styles, comments, and HTML tags into clean visible plain text.
 * @param {string} html
 * @returns {string}
 */
export function extractVisibleText(html) {
  if (!html) return "";

  let cleaned = String(html)
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|svg|template|head)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");

  cleaned = cleaned.replace(
    /<\/?(p|div|section|article|header|footer|nav|aside|main|li|tr|td|th|h[1-6]|br|hr|blockquote|pre|dt|dd|ul|ol|table)\b[^>]*>/gi,
    "\n",
  );

  cleaned = cleaned.replace(/<[^>]+>/g, " ");
  cleaned = decodeHtmlEntities(cleaned);

  const lines = cleaned
    .split(/\r?\n/)
    .map((line) => line.replace(/[ \t\f\v]+/g, " ").trim())
    .filter(Boolean);

  return lines.join("\n").trim();
}

/**
 * Parse candidate URLs from a `leads.md` markdown table.
 * Rows with Status `manual` are returned in `manual` and skipped from `urls`.
 * @param {string} markdown
 * @returns {{ urls: string[], manual: string[] }}
 */
export function extractUrlsFromLeadsMarkdown(markdown) {
  const urls = [];
  const manual = [];

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line.startsWith("|")) continue;
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());
    if (cells.length < 6) continue;
    // Skip header / separator rows
    if (/^[-:\s]+$/.test(cells[0]) || cells[0].toLowerCase() === "id") continue;

    const url = cells[1];
    const status = cells[5].toLowerCase();
    if (!/^https?:\/\//i.test(url)) continue;

    if (status === "manual") {
      manual.push(url);
    } else {
      urls.push(url);
    }
  }

  return { urls, manual };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseArgs(argv) {
  const options = {
    urls: [],
    fromLeads: null,
    cacheDir: DEFAULT_CACHE_DIR,
    delayMs: DEFAULT_DELAY_MS,
    maxPages: DEFAULT_MAX_PAGES,
    force: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--from-leads") {
      options.fromLeads = argv[++i];
    } else if (arg === "--cache-dir") {
      options.cacheDir = argv[++i];
    } else if (arg === "--delay-ms") {
      options.delayMs = Number.parseInt(argv[++i], 10);
    } else if (arg === "--max-pages") {
      options.maxPages = Number.parseInt(argv[++i], 10);
    } else if (arg === "--force") {
      options.force = true;
    } else if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      options.urls.push(arg);
    }
  }

  return options;
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.1",
    },
    redirect: "follow",
  });
  return {
    status: response.status,
    ok: response.ok,
    contentType: response.headers.get("content-type") ?? "",
    text: await response.text(),
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(
      "Usage: node scripts/content/fetch-page.mjs [--from-leads <path>] [url ...] [--cache-dir .cache/claims] [--delay-ms 5000] [--max-pages 60] [--force]",
    );
    return;
  }

  let candidateUrls = [...options.urls];
  if (options.fromLeads) {
    const md = await readFile(options.fromLeads, "utf8");
    const parsed = extractUrlsFromLeadsMarkdown(md);
    for (const url of parsed.manual) {
      console.log(`[manual] Skipped lead marked manual: ${url}`);
    }
    candidateUrls.push(...parsed.urls);
  }

  // Deduplicate while preserving order.
  candidateUrls = [...new Set(candidateUrls.map((u) => u.trim()).filter(Boolean))];
  if (candidateUrls.length === 0) {
    console.error("No URLs provided. Pass URLs or --from-leads <path>.");
    process.exitCode = 1;
    return;
  }

  if (!Number.isFinite(options.delayMs) || options.delayMs < 0) {
    console.error(`Invalid --delay-ms: ${options.delayMs}`);
    process.exitCode = 1;
    return;
  }

  if (candidateUrls.length > options.maxPages) {
    console.error(
      `Refusing batch of ${candidateUrls.length} URLs: exceeds max cap of ${options.maxPages} pages.`,
    );
    process.exitCode = 1;
    return;
  }

  await mkdir(options.cacheDir, { recursive: true });
  const existingFiles = (await readdir(options.cacheDir)).filter((f) => f.endsWith(".txt"));
  let cachedCount = existingFiles.length;

  /** @type {Map<string, string | null>} */
  const robotsCache = new Map();
  let requestsMade = 0;

  async function politeWait() {
    if (requestsMade > 0 && options.delayMs > 0) {
      await sleep(options.delayMs);
    }
  }

  const today = new Date().toISOString().slice(0, 10);

  for (const url of candidateUrls) {
    if (isLoginUrl(url)) {
      console.error(`[refused] Login or non-HTTP(S) URL blocked: ${url}`);
      continue;
    }

    const outPath = path.join(options.cacheDir, cacheFilenameForUrl(url));
    const alreadyCached = existsSync(outPath);
    if (alreadyCached && !options.force) {
      console.log(`[cached] Already fetched: ${url} -> ${outPath}`);
      continue;
    }

    if (!alreadyCached && cachedCount >= options.maxPages) {
      console.error(
        `[stopped] Cache cap of ${options.maxPages} pages reached; skipping remaining URLs.`,
      );
      process.exitCode = 1;
      break;
    }

    const parsed = new URL(url);
    if (!robotsCache.has(parsed.origin)) {
      await politeWait();
      requestsMade += 1;
      try {
        const robotsRes = await fetchText(`${parsed.origin}/robots.txt`);
        robotsCache.set(parsed.origin, robotsRes.ok ? robotsRes.text : "");
      } catch {
        robotsCache.set(parsed.origin, null);
      }
    }

    const robotsTxt = robotsCache.get(parsed.origin);
    if (robotsTxt === null) {
      console.log(`[manual] Could not fetch robots.txt for ${parsed.origin}; mark manual: ${url}`);
      continue;
    }

    const pathWithQuery = `${parsed.pathname}${parsed.search}`;
    if (!isAllowedByRobots(robotsTxt, pathWithQuery, "*")) {
      console.log(`[manual] Disallowed by robots.txt; mark manual: ${url}`);
      continue;
    }

    await politeWait();
    requestsMade += 1;

    let pageRes;
    try {
      pageRes = await fetchText(url);
    } catch (error) {
      console.log(`[manual] Network error fetching ${url}: ${error.message}`);
      continue;
    }

    if (!pageRes.ok) {
      console.log(`[manual] HTTP ${pageRes.status} for ${url}; mark manual.`);
      continue;
    }

    if (/application\/pdf/i.test(pageRes.contentType) || url.toLowerCase().endsWith(".pdf")) {
      console.log(`[manual] Binary PDF requires manual text extraction: ${url}`);
      continue;
    }

    const visible = extractVisibleText(pageRes.text);
    const payload = `URL: ${url}\nFETCHED: ${today}\n\n${visible}\n`;
    await writeFile(outPath, payload, "utf8");
    if (!alreadyCached) cachedCount += 1;
    console.log(`[ok] Saved ${url} -> ${outPath}`);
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
