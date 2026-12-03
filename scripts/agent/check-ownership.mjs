import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Extracts raw YAML front matter text from a markdown document.
 * Returns null if no valid leading front matter block is present.
 */
export function extractFrontMatter(markdown) {
  const clean = markdown.replace(/^\uFEFF/, "");
  const match = clean.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  return match ? match[1] : null;
}

/**
 * Strips unquoted inline `# ...` YAML comments and unwraps matching quotes.
 */
export function stripYamlScalar(raw) {
  let inSingle = false;
  let inDouble = false;
  let out = "";

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      out += ch;
      continue;
    }
    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      out += ch;
      continue;
    }
    if (ch === "#" && !inSingle && !inDouble) {
      if (i === 0 || /\s/.test(raw[i - 1])) {
        break;
      }
    }
    out += ch;
  }

  const trimmed = out.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function normalizePath(filePath) {
  return filePath.trim().replace(/\\/g, "/").replace(/^\.\//, "");
}

/**
 * Parses `owned:` globs from a brief's YAML front matter.
 */
export function parseOwnedGlobs(markdown) {
  const fm = extractFrontMatter(markdown);
  if (!fm) {
    return [];
  }

  const lines = fm.split(/\r?\n/);
  const globs = [];
  let inOwned = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!inOwned) {
      const keyMatch = line.match(/^owned\s*:\s*(.*)$/);
      if (keyMatch) {
        const inlineVal = stripYamlScalar(keyMatch[1]);
        if (inlineVal === "[]") {
          return [];
        }
        inOwned = true;
      }
      continue;
    }

    if (trimmed === "" || trimmed.startsWith("#")) {
      continue;
    }

    // A non-indented non-list line starts a new YAML key and ends `owned:`.
    if (!/^\s/.test(line) && !trimmed.startsWith("- ")) {
      break;
    }

    const itemMatch = line.match(/^\s*-\s+(.+)$/);
    if (!itemMatch) {
      continue;
    }

    const value = normalizePath(stripYamlScalar(itemMatch[1]));
    if (value) {
      globs.push(value);
    }
  }

  return globs;
}

function escapeRegExp(literal) {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Converts a glob pattern supporting `**` and `*` into a grounded RegExp.
 */
export function globToRegExp(glob) {
  const normalized = normalizePath(glob);
  const tokens = normalized.match(/\*\*\/|\*\*|\*|[^*]+/g) ?? [];
  let pattern = "";

  for (const token of tokens) {
    if (token === "**/") {
      pattern += "(?:.+/)?";
    } else if (token === "**") {
      pattern += ".*";
    } else if (token === "*") {
      pattern += "[^/]*";
    } else {
      pattern += escapeRegExp(token);
    }
  }

  return new RegExp(`^${pattern}$`);
}

/**
 * Returns every file in `changedFiles` that does not match any glob in `ownedGlobs`.
 */
export function findOutOfBounds(changedFiles, ownedGlobs) {
  const matchers = ownedGlobs.map(globToRegExp);
  const outOfBounds = [];

  for (const rawFile of changedFiles) {
    const file = normalizePath(rawFile);
    if (!file) {
      continue;
    }
    if (!matchers.some((re) => re.test(file))) {
      outOfBounds.push(file);
    }
  }

  return outOfBounds;
}

/**
 * Parses CLI arguments: `<brief.md> [--base <ref>] [--files <a,b>]`.
 */
export function parseGuardCliArgs(argv) {
  let briefPath = null;
  let base = "main";
  let files = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--base") {
      base = argv[i + 1] ?? "";
      i += 1;
    } else if (arg.startsWith("--base=")) {
      base = arg.slice("--base=".length);
    } else if (arg === "--files") {
      files = argv[i + 1] ?? "";
      i += 1;
    } else if (arg.startsWith("--files=")) {
      files = arg.slice("--files=".length);
    } else if (!arg.startsWith("-") && briefPath === null) {
      briefPath = arg;
    } else {
      throw new Error(`Unexpected argument: ${arg}`);
    }
  }

  return { briefPath, base, files };
}

/**
 * Returns changed file paths either from `--files` or `git diff --name-only <base>...HEAD`.
 */
export function getChangedFiles({ base, files }) {
  if (files !== null) {
    return files
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
  }

  const output = execFileSync("git", ["diff", "--name-only", `${base}...HEAD`], {
    encoding: "utf8",
  });
  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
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
      "Usage: node scripts/agent/check-ownership.mjs <brief.md> [--base <ref>] [--files <a,b>]",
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

  const ownedGlobs = parseOwnedGlobs(markdown);
  const outOfBounds = findOutOfBounds(changedFiles, ownedGlobs);

  if (outOfBounds.length > 0) {
    console.error("Files changed outside brief ownership:");
    for (const file of outOfBounds) {
      console.error(`  - ${file}`);
    }
    process.exit(1);
  }

  console.log(
    `Ownership check passed (${changedFiles.length} changed file(s) within owned globs).`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli();
}
