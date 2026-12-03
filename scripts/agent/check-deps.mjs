import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  extractFrontMatter,
  getChangedFiles,
  parseGuardCliArgs,
  stripYamlScalar,
} from "./check-ownership.mjs";

const DEP_MANIFESTS = new Set(["package.json", "package-lock.json", "Cargo.toml", "Cargo.lock"]);

/**
 * Parses `deps-approved:` boolean from a brief's YAML front matter.
 */
export function parseDepsApproved(markdown) {
  const fm = extractFrontMatter(markdown);
  if (!fm) {
    return false;
  }

  for (const line of fm.split(/\r?\n/)) {
    const match = line.match(/^deps-approved\s*:\s*(.+)$/);
    if (match) {
      return stripYamlScalar(match[1]).toLowerCase() === "true";
    }
  }

  return false;
}

/**
 * Returns any dependency manifest files in `changedFiles` if `depsApproved` is false.
 */
export function findDisallowedDepChanges(changedFiles, depsApproved) {
  if (depsApproved) {
    return [];
  }

  const flagged = [];
  for (const rawFile of changedFiles) {
    const normalized = rawFile.trim().replace(/\\/g, "/").replace(/^\.\//, "");
    if (!normalized) {
      continue;
    }
    const baseName = path.posix.basename(normalized);
    if (DEP_MANIFESTS.has(baseName)) {
      flagged.push(normalized);
    }
  }

  return flagged;
}

function runCli() {
  let parsed;
  try {
    parsed = parseGuardCliArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  if (!parsed.briefPath) {
    console.error(
      "Usage: node scripts/agent/check-deps.mjs <brief.md> [--base <ref>] [--files <a,b>]",
    );
    process.exit(1);
  }

  let markdown;
  try {
    markdown = readFileSync(parsed.briefPath, "utf8");
  } catch (err) {
    console.error(`Failed to read brief '${parsed.briefPath}': ${err.message}`);
    process.exit(1);
  }

  let changedFiles;
  try {
    changedFiles = getChangedFiles(parsed);
  } catch (err) {
    console.error(`Failed to list changed files: ${err.message}`);
    process.exit(1);
  }

  const depsApproved = parseDepsApproved(markdown);
  const disallowed = findDisallowedDepChanges(changedFiles, depsApproved);

  if (disallowed.length > 0) {
    console.error("Dependency manifests changed without deps-approved: true in brief:");
    for (const file of disallowed) {
      console.error(`  - ${file}`);
    }
    process.exit(1);
  }

  console.log("Dependency guard passed.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli();
}
