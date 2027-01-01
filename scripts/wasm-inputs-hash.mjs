// Single-source SHA-256 hash routine for browser WASM inputs, shared by
// `crates/cw-wasm/inputs-hash.sh` and `scripts/check-wasm-stamp.mjs`.
// Uses Node.js built-ins only so it runs identically on Linux, macOS, and Windows.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const WASM_INPUT_PATHS = [
  "crates/cw-domain",
  "crates/cw-classify",
  "crates/cw-lexicon",
  "crates/cw-match",
  "crates/cw-cv",
  "crates/cw-match-wasm",
  "crates/cw-cv-wasm",
  "crates/cw-pdf-wasm",
  "Cargo.toml",
  "config/rules.yaml",
  "config/lexicon.yaml",
  "config/companies.yaml",
];

export const WASM_ROOT_PACKAGES = ["cw-match-wasm", "cw-cv-wasm", "cw-pdf-wasm"];

const GIT_MAX_BUFFER = 16 * 1024 * 1024;

function compareCodePoint(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

function unquoteTomlString(raw) {
  const trimmed = raw.trim();
  if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export function parseCargoLock(lockContent) {
  const packages = [];
  let current = null;
  let inDependencies = false;

  const lines = lockContent.split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === "" || line.startsWith("#")) {
      continue;
    }

    if (line === "[[package]]") {
      if (current !== null) {
        packages.push(current);
      }
      current = {
        name: "",
        version: "",
        source: "",
        checksum: "",
        dependencies: [],
      };
      inDependencies = false;
      continue;
    }

    if (line.startsWith("[")) {
      if (current !== null) {
        packages.push(current);
        current = null;
      }
      inDependencies = false;
      continue;
    }

    if (current === null) {
      continue;
    }

    if (inDependencies) {
      const closingIndex = line.indexOf("]");
      const segment = closingIndex === -1 ? line : line.slice(0, closingIndex);
      for (const match of segment.matchAll(/"([^"]+)"/g)) {
        current.dependencies.push(match[1]);
      }
      if (closingIndex !== -1) {
        inDependencies = false;
      }
      continue;
    }

    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) {
      continue;
    }

    const key = line.slice(0, eqIndex).trim();
    const value = line.slice(eqIndex + 1).trim();

    if (key === "name") {
      current.name = unquoteTomlString(value);
    } else if (key === "version") {
      current.version = unquoteTomlString(value);
    } else if (key === "source") {
      current.source = unquoteTomlString(value);
    } else if (key === "checksum") {
      current.checksum = unquoteTomlString(value);
    } else if (key === "dependencies") {
      const openIndex = value.indexOf("[");
      const closeIndex = value.indexOf("]");
      if (openIndex !== -1) {
        const segment =
          closeIndex !== -1 ? value.slice(openIndex + 1, closeIndex) : value.slice(openIndex + 1);
        for (const match of segment.matchAll(/"([^"]+)"/g)) {
          current.dependencies.push(match[1]);
        }
        inDependencies = closeIndex === -1;
      }
    }
  }

  if (current !== null) {
    packages.push(current);
  }

  return packages;
}

function packageKey(pkg) {
  return `${pkg.name}\0${pkg.version}\0${pkg.source}`;
}

export function selectReachablePackages(packages, roots = WASM_ROOT_PACKAGES) {
  const byName = new Map();
  for (const pkg of packages) {
    let bucket = byName.get(pkg.name);
    if (!bucket) {
      bucket = [];
      byName.set(pkg.name, bucket);
    }
    bucket.push(pkg);
  }

  const visited = new Map();
  const queue = [];

  for (const rootName of roots) {
    const matches = byName.get(rootName);
    if (!matches || matches.length === 0) {
      throw new Error(`Missing WASM root package "${rootName}" in Cargo.lock.`);
    }
    for (const pkg of matches) {
      const key = packageKey(pkg);
      if (!visited.has(key)) {
        visited.set(key, pkg);
        queue.push(pkg);
      }
    }
  }

  while (queue.length > 0) {
    const current = queue.shift();
    for (const depSpec of current.dependencies) {
      const parts = depSpec.split(" ");
      const depName = parts[0];
      const depVersion = parts[1];
      const depSource =
        parts.length > 2
          ? parts
              .slice(2)
              .join(" ")
              .replace(/^\(|\)$/g, "")
          : "";

      const candidates = byName.get(depName) ?? [];
      for (const candidate of candidates) {
        if (depVersion && candidate.version !== depVersion) {
          continue;
        }
        if (depSource && candidate.source !== depSource) {
          continue;
        }
        const key = packageKey(candidate);
        if (!visited.has(key)) {
          visited.set(key, candidate);
          queue.push(candidate);
        }
      }
    }
  }

  return [...visited.values()].sort(
    (a, b) =>
      compareCodePoint(a.name, b.name) ||
      compareCodePoint(a.version, b.version) ||
      compareCodePoint(a.source, b.source),
  );
}

export function formatCanonicalPackages(packages) {
  return packages
    .map((pkg) => {
      const lines = ["[[package]]", `name = "${pkg.name}"`, `version = "${pkg.version}"`];
      if (pkg.source) {
        lines.push(`source = "${pkg.source}"`);
      }
      if (pkg.checksum) {
        lines.push(`checksum = "${pkg.checksum}"`);
      }
      if (pkg.dependencies.length > 0) {
        const sortedDeps = [...pkg.dependencies].sort(compareCodePoint);
        lines.push("dependencies = [");
        for (const dep of sortedDeps) {
          lines.push(` "${dep}",`);
        }
        lines.push("]");
      }
      return lines.join("\n");
    })
    .join("\n\n");
}

export function computeWasmInputsHash(cwd = process.cwd()) {
  const listing = execFileSync("git", ["ls-files", "-s", "--", ...WASM_INPUT_PATHS], {
    cwd,
    encoding: "utf8",
    maxBuffer: GIT_MAX_BUFFER,
  })
    .split(/\r?\n/)
    .filter(
      (line) =>
        line !== "" &&
        !line.includes("/tests/") &&
        !line.includes("inputs-hash.sh") &&
        !line.includes("build.sh"),
    )
    .map((line) => `${line}\n`)
    .join("");

  let lockContent;
  try {
    lockContent = execFileSync("git", ["show", ":Cargo.lock"], {
      cwd,
      encoding: "utf8",
      maxBuffer: GIT_MAX_BUFFER,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    throw new Error("Missing Cargo.lock in the Git index.");
  }

  const packages = parseCargoLock(lockContent);
  const reachable = selectReachablePackages(packages, WASM_ROOT_PACKAGES);
  const canonicalLock = formatCanonicalPackages(reachable);

  const payload = `${listing}# cargo-lock-wasm-reachable\n${canonicalLock}\n`;
  return createHash("sha256").update(payload).digest("hex");
}

const isMain =
  typeof process.argv[1] === "string" &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  try {
    process.stdout.write(`${computeWasmInputsHash()}\n`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
}
