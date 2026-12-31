#!/usr/bin/env node
/**
 * Apply a version-controlled GitHub repository ruleset via `gh api`.
 *
 * Dry-run by default. Pass `--apply` (without `--dry-run`) to create or update the ruleset on
 * GitHub. Requires repository administration permissions on the authenticated `gh` session.
 *
 * Usage:
 *   node scripts/ops/apply-ruleset.mjs [--dry-run] [--file .github/rulesets/main.json] [--repo owner/repo]
 *   node scripts/ops/apply-ruleset.mjs --apply [--file .github/rulesets/main.json] [--repo owner/repo]
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const DEFAULT_RULESET_PATH = ".github/rulesets/main.json";
export const DEFAULT_REPO = "pceba/path";

const VALID_ENFORCEMENTS = new Set(["active", "evaluate", "disabled"]);
const VALID_TARGETS = new Set(["branch", "tag", "push"]);
const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const GITHUB_API_HEADERS = [
  "-H",
  "Accept: application/vnd.github+json",
  "-H",
  "X-GitHub-Api-Version: 2022-11-28",
];

/**
 * Parse `owner/repo` from a GitHub git remote URL (HTTPS or SSH).
 * @param {string} remoteUrl
 * @returns {string | null}
 */
export function parseRepoFromRemoteUrl(remoteUrl) {
  const trimmed = String(remoteUrl ?? "").trim();
  const match = trimmed.match(/github\.com[:/]([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+?)(?:\.git)?$/);
  return match ? match[1] : null;
}

/**
 * Parse CLI arguments for apply-ruleset.mjs.
 * @param {string[]} argv
 * @returns {{ apply: boolean, dryRun: boolean, filePath: string, repo: string | null }}
 */
export function parseArgs(argv) {
  let apply = false;
  let dryRun = false;
  let filePath = DEFAULT_RULESET_PATH;
  let repo = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--apply") {
      apply = true;
      continue;
    }
    if (arg === "--dry-run") {
      dryRun = true;
      continue;
    }
    if (arg === "--file") {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("--file requires a path argument.");
      }
      filePath = next;
      i += 1;
      continue;
    }
    if (arg.startsWith("--file=")) {
      const value = arg.slice("--file=".length);
      if (!value) {
        throw new Error("--file requires a path argument.");
      }
      filePath = value;
      continue;
    }
    if (arg === "--repo") {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        throw new Error("--repo requires an owner/repo argument.");
      }
      repo = next;
      i += 1;
      continue;
    }
    if (arg.startsWith("--repo=")) {
      const value = arg.slice("--repo=".length);
      if (!value) {
        throw new Error("--repo requires an owner/repo argument.");
      }
      repo = value;
      continue;
    }
    throw new Error(`Unknown argument: ${arg}`);
  }

  if (repo !== null && !REPO_RE.test(repo)) {
    throw new Error(`Invalid --repo value "${repo}" (expected owner/repo).`);
  }

  return {
    apply: apply && !dryRun,
    dryRun: dryRun || !apply,
    filePath,
    repo,
  };
}

/**
 * Validate a parsed GitHub repository ruleset definition.
 * @param {unknown} ruleset
 * @returns {Record<string, unknown>}
 */
export function validateRuleset(ruleset) {
  if (!ruleset || typeof ruleset !== "object" || Array.isArray(ruleset)) {
    throw new Error("Ruleset definition must be a JSON object.");
  }

  const record = /** @type {Record<string, unknown>} */ (ruleset);

  if (typeof record.name !== "string" || record.name.trim().length === 0) {
    throw new Error("Ruleset must define a non-empty string 'name'.");
  }

  if (typeof record.target !== "string" || !VALID_TARGETS.has(record.target)) {
    throw new Error(`Ruleset 'target' must be one of: ${Array.from(VALID_TARGETS).join(", ")}.`);
  }

  if (typeof record.enforcement !== "string" || !VALID_ENFORCEMENTS.has(record.enforcement)) {
    throw new Error(
      `Ruleset 'enforcement' must be one of: ${Array.from(VALID_ENFORCEMENTS).join(", ")}.`,
    );
  }

  const conditions = /** @type {Record<string, unknown> | undefined} */ (record.conditions);
  const refName = /** @type {Record<string, unknown> | undefined} */ (conditions?.ref_name);
  const include = refName?.include;
  if (
    !Array.isArray(include) ||
    include.length === 0 ||
    include.some((item) => typeof item !== "string" || item.trim().length === 0)
  ) {
    throw new Error(
      "Ruleset must define non-empty string entries in 'conditions.ref_name.include'.",
    );
  }

  if (!Array.isArray(record.rules) || record.rules.length === 0) {
    throw new Error("Ruleset must define a non-empty 'rules' array.");
  }

  for (const [index, rule] of record.rules.entries()) {
    if (!rule || typeof rule !== "object" || Array.isArray(rule)) {
      throw new Error(`Ruleset rule at index ${index} must be an object.`);
    }
    const ruleRecord = /** @type {Record<string, unknown>} */ (rule);
    if (typeof ruleRecord.type !== "string" || ruleRecord.type.trim().length === 0) {
      throw new Error(`Ruleset rule at index ${index} must define a non-empty string 'type'.`);
    }
    if (ruleRecord.type === "required_status_checks") {
      const params = /** @type {Record<string, unknown> | undefined} */ (ruleRecord.parameters);
      const checks = params?.required_status_checks;
      if (
        !Array.isArray(checks) ||
        checks.length === 0 ||
        checks.some(
          (check) =>
            !check ||
            typeof check !== "object" ||
            typeof (/** @type {Record<string, unknown>} */ (check).context) !== "string" ||
            /** @type {string} */ (/** @type {Record<string, unknown>} */ (check).context).trim()
              .length === 0,
        )
      ) {
        throw new Error(
          "Ruleset 'required_status_checks' rule must define non-empty 'parameters.required_status_checks' contexts.",
        );
      }
    }
  }

  return record;
}

/**
 * Find an existing repository ruleset matching the desired ruleset's name (and target, when present).
 * @param {unknown} existingRulesets
 * @param {{ name: string, target?: string }} ruleset
 * @returns {{ id: number, name: string, target?: string } | null}
 */
export function findExistingRuleset(existingRulesets, ruleset) {
  if (!Array.isArray(existingRulesets)) {
    return null;
  }
  const match = existingRulesets.find((candidate) => {
    if (!candidate || typeof candidate !== "object") {
      return false;
    }
    const item = /** @type {Record<string, unknown>} */ (candidate);
    if (item.name !== ruleset.name) {
      return false;
    }
    if (
      typeof item.target === "string" &&
      typeof ruleset.target === "string" &&
      item.target !== ruleset.target
    ) {
      return false;
    }
    return Number.isInteger(item.id) && /** @type {number} */ (item.id) > 0;
  });

  return match ? /** @type {{ id: number, name: string, target?: string }} */ (match) : null;
}

/**
 * Build the GitHub API request plan (create via POST or update via PUT).
 * @param {{ repo: string, ruleset: Record<string, unknown>, existingRuleset: { id: number } | null }} params
 * @returns {{ action: "create" | "update", method: "POST" | "PUT", endpoint: string, existingId: number | null, ghArgs: string[], payload: Record<string, unknown> }}
 */
export function buildRulesetRequest({ repo, ruleset, existingRuleset }) {
  if (!REPO_RE.test(repo)) {
    throw new Error(`Invalid repository "${repo}" (expected owner/repo).`);
  }

  const hasExisting =
    existingRuleset !== null &&
    existingRuleset !== undefined &&
    Number.isInteger(existingRuleset.id) &&
    existingRuleset.id > 0;

  const action = hasExisting ? "update" : "create";
  const method = hasExisting ? "PUT" : "POST";
  const existingId = hasExisting ? existingRuleset.id : null;
  const endpoint = hasExisting ? `repos/${repo}/rulesets/${existingId}` : `repos/${repo}/rulesets`;

  const ghArgs = ["api", "--method", method, ...GITHUB_API_HEADERS, endpoint, "--input", "-"];

  return {
    action,
    method,
    endpoint,
    existingId,
    ghArgs,
    payload: ruleset,
  };
}

/**
 * Execute or preview applying a repository ruleset.
 * @param {{
 *   repo: string,
 *   ruleset: unknown,
 *   apply: boolean,
 *   listRulesets: (repo: string) => unknown,
 *   executeRequest: (request: ReturnType<typeof buildRulesetRequest>) => unknown,
 *   log?: (line: string) => void,
 * }} options
 * @returns {{ mode: "dry-run" | "apply", request: ReturnType<typeof buildRulesetRequest>, lookupSkipped: boolean, response?: unknown }}
 */
export function applyRuleset({
  repo,
  ruleset,
  apply,
  listRulesets,
  executeRequest,
  log = console.log,
}) {
  const validated = validateRuleset(ruleset);
  let existingRulesets = [];
  let lookupSkipped = false;

  try {
    existingRulesets = listRulesets(repo);
  } catch (error) {
    if (apply) {
      throw error;
    }
    lookupSkipped = true;
    const message = error instanceof Error ? error.message : String(error);
    log(
      `Note: could not query existing rulesets via gh api (${message}); previewing create request.`,
    );
  }

  const existingRuleset = findExistingRuleset(existingRulesets, {
    name: /** @type {string} */ (validated.name),
    target: /** @type {string} */ (validated.target),
  });
  const request = buildRulesetRequest({ repo, ruleset: validated, existingRuleset });

  if (!apply) {
    log(`Dry run: would ${request.action} ruleset "${validated.name}" on ${repo}.`);
    log(`Planned request: ${request.method} /${request.endpoint}`);
    log(`Command: gh ${request.ghArgs.join(" ")}`);
    log("Payload:");
    log(JSON.stringify(request.payload, null, 2));
    log("No changes applied. Re-run with --apply to update GitHub repository settings.");
    return { mode: "dry-run", request, lookupSkipped };
  }

  const response = executeRequest(request);
  log(`Applied ruleset "${validated.name}" via ${request.method} /${request.endpoint}.`);
  return { mode: "apply", request, lookupSkipped, response };
}

function detectRepo() {
  try {
    const remoteUrl = execFileSync("git", ["remote", "get-url", "origin"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
    return parseRepoFromRemoteUrl(remoteUrl) ?? DEFAULT_REPO;
  } catch {
    return DEFAULT_REPO;
  }
}

function formatExecError(error) {
  if (error && typeof error === "object" && "stderr" in error && error.stderr) {
    const stderr = String(error.stderr).trim();
    if (stderr) {
      return stderr.split(/\r?\n/)[0];
    }
  }
  return error instanceof Error ? error.message : String(error);
}

function listRulesetsViaGh(repo) {
  try {
    const stdout = execFileSync("gh", ["api", ...GITHUB_API_HEADERS, `repos/${repo}/rulesets`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return JSON.parse(stdout);
  } catch (error) {
    throw new Error(`gh api repos/${repo}/rulesets failed: ${formatExecError(error)}`);
  }
}

function executeRequestViaGh(request) {
  try {
    const stdout = execFileSync("gh", request.ghArgs, {
      encoding: "utf8",
      input: JSON.stringify(request.payload),
      stdio: ["pipe", "pipe", "pipe"],
    });
    return stdout.trim() ? JSON.parse(stdout) : null;
  } catch (error) {
    throw new Error(
      `gh api ${request.method} ${request.endpoint} failed: ${formatExecError(error)}`,
    );
  }
}

function runCli() {
  const args = parseArgs(process.argv.slice(2));
  const repo = args.repo ?? detectRepo();
  const resolvedPath = path.resolve(process.cwd(), args.filePath);
  const raw = fs.readFileSync(resolvedPath, "utf8");
  const ruleset = JSON.parse(raw);

  applyRuleset({
    repo,
    ruleset,
    apply: args.apply,
    listRulesets: listRulesetsViaGh,
    executeRequest: executeRequestViaGh,
  });
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  try {
    runCli();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`apply-ruleset failed: ${message}`);
    process.exit(1);
  }
}
