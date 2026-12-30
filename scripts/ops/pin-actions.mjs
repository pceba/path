#!/usr/bin/env node
/**
 * Scan .github/workflows/*.yml and pin third-party GitHub Actions to 40-char commit SHAs.
 * Usage:
 *   node scripts/ops/pin-actions.mjs --check    # fail if any action is unpinned
 *   node scripts/ops/pin-actions.mjs --dry-run  # resolve SHAs via gh api without writing
 *   node scripts/ops/pin-actions.mjs            # pin all workflows in place via gh api
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const SHA40_RE = /^[0-9a-f]{40}$/;
export const SHA256_RE = /^sha256:[0-9a-f]{64}$/;

const USES_LINE_RE = /^(\s*(?:-\s+)?uses:\s*)(['"]?)([^'"#\s]+)\2(.*)$/;
const DOCKER_PREFIX = "docker://";

/**
 * Parse a workflow `uses:` line for third-party GitHub Actions, Docker images,
 * and malformed targets. Local (`./`) references and non-`uses:` lines return null.
 * @param {string} line
 * @returns {{ prefix: string, quote: string, actionPath: string, ownerRepo: string | null, ref: string, isPinned: boolean, kind?: "docker" | "malformed", error?: string } | null}
 */
export function parseUsesLine(line) {
  const trimmed = line.trim();
  if (trimmed.startsWith("#")) {
    return null;
  }
  const match = line.match(USES_LINE_RE);
  if (!match) {
    return null;
  }

  const [, prefix, quote, rawTarget] = match;
  if (rawTarget.startsWith("./")) {
    return null;
  }

  if (rawTarget.startsWith(DOCKER_PREFIX)) {
    const atIndex = rawTarget.lastIndexOf("@");
    const hasImageAndRef = atIndex > DOCKER_PREFIX.length && atIndex < rawTarget.length - 1;
    const actionPath = hasImageAndRef ? rawTarget.slice(0, atIndex) : rawTarget;
    const ref = hasImageAndRef ? rawTarget.slice(atIndex + 1) : "";
    const isPinned = SHA256_RE.test(ref);
    return {
      prefix,
      quote,
      actionPath,
      ownerRepo: null,
      ref,
      isPinned,
      kind: "docker",
      ...(isPinned
        ? {}
        : { error: `unpinned docker image "${rawTarget}" (expected @sha256:<64-hex>)` }),
    };
  }

  const atIndex = rawTarget.lastIndexOf("@");
  if (atIndex <= 0 || atIndex === rawTarget.length - 1) {
    return {
      prefix,
      quote,
      actionPath: rawTarget,
      ownerRepo: null,
      ref: "",
      isPinned: false,
      kind: "malformed",
      error: `malformed uses target "${rawTarget}"`,
    };
  }

  const actionPath = rawTarget.slice(0, atIndex);
  const ref = rawTarget.slice(atIndex + 1);
  const segments = actionPath.split("/");
  if (segments.length < 2 || !segments[0] || !segments[1]) {
    return {
      prefix,
      quote,
      actionPath: rawTarget,
      ownerRepo: null,
      ref: "",
      isPinned: false,
      kind: "malformed",
      error: `malformed uses target "${rawTarget}"`,
    };
  }

  return {
    prefix,
    quote,
    actionPath,
    ownerRepo: `${segments[0]}/${segments[1]}`,
    ref,
    isPinned: SHA40_RE.test(ref),
  };
}

/**
 * Resolve and pin all third-party `uses:` lines in a workflow YAML string.
 * @param {string} content
 * @param {(ownerRepo: string, ref: string) => Promise<string> | string} resolveSha
 * @returns {Promise<{ updatedText: string, changes: Array<{ lineNumber: number, actionPath: string, ref: string, sha: string }>, alreadyPinned: Array<{ lineNumber: number, actionPath: string, ref: string }> }>}
 */
export async function pinWorkflowContent(content, resolveSha) {
  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const lines = content.split(/\r?\n/);
  const changes = [];
  const alreadyPinned = [];

  for (let i = 0; i < lines.length; i += 1) {
    const parsed = parseUsesLine(lines[i]);
    if (!parsed) {
      continue;
    }
    if (parsed.isPinned) {
      alreadyPinned.push({
        lineNumber: i + 1,
        actionPath: parsed.actionPath,
        ref: parsed.ref,
      });
      continue;
    }
    if (!parsed.ownerRepo) {
      throw new Error(`Cannot auto-pin line ${i + 1}: ${parsed.error ?? parsed.actionPath}`);
    }

    const sha = (await resolveSha(parsed.ownerRepo, parsed.ref)).trim();
    if (!SHA40_RE.test(sha)) {
      throw new Error(`Invalid commit SHA "${sha}" returned for ${parsed.ownerRepo}@${parsed.ref}`);
    }

    lines[i] =
      `${parsed.prefix}${parsed.quote}${parsed.actionPath}@${sha}${parsed.quote} # ${parsed.ref}`;
    changes.push({
      lineNumber: i + 1,
      actionPath: parsed.actionPath,
      ref: parsed.ref,
      sha,
    });
  }

  return {
    updatedText: lines.join(eol),
    changes,
    alreadyPinned,
  };
}

function resolveViaGh(cache) {
  return (ownerRepo, ref) => {
    const key = `${ownerRepo}@${ref}`;
    if (cache.has(key)) {
      return cache.get(key);
    }
    const sha = execFileSync(
      "gh",
      ["api", `repos/${ownerRepo}/commits/${encodeURIComponent(ref)}`, "--jq", ".sha"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    ).trim();
    cache.set(key, sha);
    return sha;
  };
}

function getWorkflowFiles(workflowsDir) {
  if (!fs.existsSync(workflowsDir)) {
    return [];
  }
  return fs
    .readdirSync(workflowsDir)
    .filter((name) => name.endsWith(".yml") || name.endsWith(".yaml"))
    .sort()
    .map((name) => path.join(workflowsDir, name));
}

async function runCli() {
  const args = new Set(process.argv.slice(2));
  const checkOnly = args.has("--check");
  const dryRun = args.has("--dry-run");
  const workflowsDir = path.resolve(process.cwd(), ".github/workflows");
  const files = getWorkflowFiles(workflowsDir);

  if (checkOnly) {
    const unpinned = [];
    for (const file of files) {
      const rel = path.relative(process.cwd(), file);
      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
      lines.forEach((line, idx) => {
        const parsed = parseUsesLine(line);
        if (parsed && !parsed.isPinned) {
          const detail = parsed.error ?? `${parsed.actionPath}@${parsed.ref}`;
          unpinned.push(`${rel}:${idx + 1} ${detail}`);
        }
      });
    }

    if (unpinned.length > 0) {
      console.error("Unpinned or malformed GitHub Actions found:");
      for (const item of unpinned) {
        console.error(`  - ${item}`);
      }
      process.exit(1);
    }
    console.log("All third-party GitHub Actions are SHA-pinned.");
    return;
  }

  const resolver = resolveViaGh(new Map());
  let totalChanges = 0;

  for (const file of files) {
    const rel = path.relative(process.cwd(), file);
    const original = fs.readFileSync(file, "utf8");
    const result = await pinWorkflowContent(original, resolver);
    if (result.changes.length === 0) {
      continue;
    }
    totalChanges += result.changes.length;
    console.log(`${rel}: ${result.changes.length} action(s) resolved`);
    for (const change of result.changes) {
      console.log(`  L${change.lineNumber}: ${change.actionPath}@${change.ref} -> ${change.sha}`);
    }
    if (!dryRun) {
      fs.writeFileSync(file, result.updatedText, "utf8");
    }
  }

  if (totalChanges === 0) {
    console.log("No unpinned actions found.");
  } else if (dryRun) {
    console.log(`Dry run complete (${totalChanges} changes not written).`);
  } else {
    console.log(`Pinned ${totalChanges} action reference(s).`);
  }
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  runCli().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`pin-actions failed: ${message}`);
    process.exit(1);
  });
}
