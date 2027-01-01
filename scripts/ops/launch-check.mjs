import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const PLACEHOLDERS = [
  { token: "{{CONTROLLER_NAME}}", envKey: "NEXT_PUBLIC_CONTROLLER_NAME" },
  { token: "{{CONTROLLER_ID}}", envKey: "NEXT_PUBLIC_CONTROLLER_ID" },
  { token: "{{CONTROLLER_ADDRESS}}", envKey: "NEXT_PUBLIC_CONTROLLER_ADDRESS" },
  { token: "{{CONTACT_EMAIL}}", envKey: "NEXT_PUBLIC_CONTACT_EMAIL" },
];

const LEGAL_SLUGS = [
  "privacidad",
  "aviso-legal",
  "terminos",
  "cookies",
  "accesibilidad",
  "patrocinio",
];

const AI_ACT_DISCLOSURE_FILE = "src/components/byok/AiDisclosure.tsx";

const AI_ACT_CONSUMER_FILES = [
  "src/components/practice/ChatPanel.tsx",
  "src/components/cv-review/CvReview.tsx",
];

const AI_ACT_LABEL = "Estás hablando con una IA:";
const AI_ACT_COMPONENT_TAG = "<AiDisclosure";

const PUNCTUATION_DIRS = [
  "src/app/(public)/empresas",
  "src/app/(public)/para-empresas",
  "src/app/(public)/consejo-editorial",
  "src/app/(public)/semanal",
  "src/app/(public)/comunidad/asociaciones",
  "src/app/(public)/preparacion/ejercicios",
];

const UNREVIEWED_REVIEWERS = new Set([
  "",
  "founder",
  "el equipo fundador",
  "pendiente",
  "none",
  "null",
  "todo",
  "tbd",
]);

function walkFiles(dirPath, extensions, { skipTests = false } = {}) {
  if (!fs.existsSync(dirPath)) return [];
  const results = [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".git") {
      continue;
    }
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (skipTests && entry.name === "__tests__") continue;
      results.push(...walkFiles(fullPath, extensions, { skipTests }));
      continue;
    }
    if (skipTests && /\.(test|spec)\.[^.]+$/i.test(entry.name)) continue;
    if (extensions.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, " "))
    .split("\n")
    .map((line) => line.replace(/(^|[^:])\/\/.*$/, "$1"))
    .join("\n");
}

function checkLegalPlaceholders(rootDir, env, strict) {
  const dirs = [path.join(rootDir, "src"), path.join(rootDir, "content", "legal")];
  const files = dirs.flatMap((dir) =>
    walkFiles(dir, [".ts", ".tsx", ".mdx", ".md"], { skipTests: true }),
  );
  const hits = new Map();

  for (const filePath of files) {
    const content = fs.readFileSync(filePath, "utf8");
    for (const item of PLACEHOLDERS) {
      if (content.includes(item.token)) {
        const list = hits.get(item.token) ?? [];
        list.push(path.relative(rootDir, filePath).replaceAll("\\", "/"));
        hits.set(item.token, list);
      }
    }
  }

  if (hits.size === 0) {
    return {
      name: "legal-placeholders",
      status: "pass",
      detail: "Sin marcadores legales pendientes en src/.",
    };
  }

  const unresolved = [];
  for (const item of PLACEHOLDERS) {
    if (!hits.has(item.token)) continue;
    const envValue = String(env?.[item.envKey] ?? "").trim();
    if (!envValue) {
      unresolved.push(`${item.token} (falta ${item.envKey} en ${hits.get(item.token).join(", ")})`);
    }
  }

  if (unresolved.length === 0) {
    return {
      name: "legal-placeholders",
      status: "pass",
      detail: `Marcadores cubiertos por variables NEXT_PUBLIC_* (${[...hits.keys()].join(", ")}).`,
    };
  }

  return {
    name: "legal-placeholders",
    status: strict ? "fail" : "warn",
    detail: `Marcadores sin resolver: ${unresolved.join("; ")}`,
  };
}

function checkSecurityTxt(rootDir) {
  const filePath = path.join(rootDir, "public", ".well-known", "security.txt");
  if (!fs.existsSync(filePath)) {
    return {
      name: "security-txt",
      status: "fail",
      detail: "Falta public/.well-known/security.txt.",
    };
  }

  const raw = fs.readFileSync(filePath, "utf8");
  const activeLines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));

  const hasContact = activeLines.some((line) => /^Contact:\s*\S+/i.test(line));
  if (!hasContact) {
    return {
      name: "security-txt",
      status: "fail",
      detail: "public/.well-known/security.txt no incluye una línea Contact: válida.",
    };
  }

  const expiresLine = activeLines.find((line) => /^Expires:\s*.+$/i.test(line));
  if (!expiresLine) {
    return {
      name: "security-txt",
      status: "fail",
      detail: "public/.well-known/security.txt no incluye la cabecera Expires:.",
    };
  }

  const expiresValue = expiresLine.replace(/^Expires:\s*/i, "").trim();
  const expiresMs = Date.parse(expiresValue);
  if (Number.isNaN(expiresMs)) {
    return {
      name: "security-txt",
      status: "fail",
      detail: `Fecha Expires inválida en security.txt: "${expiresValue}".`,
    };
  }

  if (expiresMs <= Date.now()) {
    return {
      name: "security-txt",
      status: "fail",
      detail: `security.txt caducado (Expires: ${expiresValue}).`,
    };
  }

  return {
    name: "security-txt",
    status: "pass",
    detail: `Contact presente y Expires vigente (${expiresValue}).`,
  };
}

function parseCatalogStatuses(rootDir) {
  const catalogPath = path.join(rootDir, "content", "catalog.ts");
  if (!fs.existsSync(catalogPath)) return null;

  const content = stripComments(fs.readFileSync(catalogPath, "utf8"));
  const statuses = new Map();
  const entryRegex = /slug:\s*["']([^"']+)["'][\s\S]{0,600}?status:\s*["'](live|preparing)["']/g;
  for (const match of content.matchAll(entryRegex)) {
    statuses.set(match[1], match[2]);
  }
  return statuses;
}

function checkIndustryReviewer(rootDir, slug) {
  const metaPath = path.join(rootDir, "content", "industrias", slug, "meta.ts");
  if (!fs.existsSync(metaPath)) return null;

  const content = stripComments(fs.readFileSync(metaPath, "utf8"));
  const reviewerMatch = content.match(/\breviewer\s*:\s*(?:["']([^"']*)["']|null|undefined)/);
  if (!reviewerMatch) {
    return { reviewed: false, reason: "sin campo reviewer en meta.ts" };
  }

  const reviewer = (reviewerMatch[1] ?? "").trim().toLowerCase();
  if (UNREVIEWED_REVIEWERS.has(reviewer)) {
    return {
      reviewed: false,
      reason: `reviewer="${reviewer || "vacío"}" en content/industrias/${slug}/meta.ts`,
    };
  }

  return { reviewed: true, reviewer: reviewerMatch[1].trim() };
}

function checkSeoIndexing(rootDir, strict) {
  const indexingPath = path.join(rootDir, "src", "lib", "seo", "indexing.ts");
  if (!fs.existsSync(indexingPath)) {
    return {
      name: "seo-indexing",
      status: "fail",
      detail: "Falta src/lib/seo/indexing.ts.",
    };
  }

  const content = stripComments(fs.readFileSync(indexingPath, "utf8"));
  const match = content.match(
    /\bINDEXED_INDUSTRIES\b(?:\s*:\s*[^=]+)?\s*=\s*(?:new\s+Set(?:<[^>]+>)?\s*\(\s*)?(\[[\s\S]*?\])/,
  );

  if (!match) {
    return {
      name: "seo-indexing",
      status: "fail",
      detail: "No se pudo leer INDEXED_INDUSTRIES en src/lib/seo/indexing.ts.",
    };
  }

  const indexed = [...match[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1]);
  const catalogStatuses = parseCatalogStatuses(rootDir);
  const hardProblems = [];
  const reviewPending = [];

  for (const slug of indexed) {
    if (catalogStatuses) {
      const status = catalogStatuses.get(slug);
      if (status !== "live") {
        hardProblems.push(`${slug} (status=${status ?? "desconocido"} en catalog.ts)`);
        continue;
      }
    }
    const reviewCheck = checkIndustryReviewer(rootDir, slug);
    if (reviewCheck && !reviewCheck.reviewed) {
      reviewPending.push(`${slug} (${reviewCheck.reason})`);
    }
  }

  const listLabel = indexed.length > 0 ? indexed.join(", ") : "ninguna";
  if (hardProblems.length > 0) {
    return {
      name: "seo-indexing",
      status: "fail",
      detail: `INDEXED_INDUSTRIES=[${listLabel}] incluye guías no publicadas: ${hardProblems.join("; ")}`,
    };
  }

  if (reviewPending.length > 0) {
    return {
      name: "seo-indexing",
      status: strict ? "fail" : "warn",
      detail: `INDEXED_INDUSTRIES=[${listLabel}] pendiente de revisor profesional nombrado: ${reviewPending.join("; ")}`,
    };
  }

  return {
    name: "seo-indexing",
    status: "pass",
    detail: `INDEXED_INDUSTRIES=[${listLabel}].`,
  };
}

function checkAiActLabels(rootDir) {
  const missing = [];

  const disclosurePath = path.join(rootDir, AI_ACT_DISCLOSURE_FILE);
  if (!fs.existsSync(disclosurePath)) {
    missing.push(`${AI_ACT_DISCLOSURE_FILE} (archivo ausente)`);
  } else {
    const content = stripComments(fs.readFileSync(disclosurePath, "utf8"));
    if (!content.includes(AI_ACT_LABEL)) {
      missing.push(`${AI_ACT_DISCLOSURE_FILE} (falta "${AI_ACT_LABEL}")`);
    }
  }

  for (const relPath of AI_ACT_CONSUMER_FILES) {
    const fullPath = path.join(rootDir, relPath);
    if (!fs.existsSync(fullPath)) {
      missing.push(`${relPath} (archivo ausente)`);
      continue;
    }
    const content = stripComments(fs.readFileSync(fullPath, "utf8"));
    if (!content.includes(AI_ACT_COMPONENT_TAG)) {
      missing.push(`${relPath} (falta "${AI_ACT_COMPONENT_TAG}")`);
    }
  }

  if (missing.length > 0) {
    return {
      name: "ai-act-label",
      status: "fail",
      detail: `Aviso AI Act art. 50 incompleto: ${missing.join("; ")}`,
    };
  }

  return {
    name: "ai-act-label",
    status: "pass",
    detail: `Etiqueta "${AI_ACT_LABEL}" en AiDisclosure y renderizada en ChatPanel y CvReview.`,
  };
}

function checkLegalPages(rootDir) {
  const missing = [];
  for (const slug of LEGAL_SLUGS) {
    const dir = path.join(rootDir, "src", "app", "(public)", "legal", slug);
    const hasPage = ["page.tsx", "page.ts", "page.mdx", "page.jsx"].some((file) =>
      fs.existsSync(path.join(dir, file)),
    );
    if (!hasPage) {
      missing.push(`/legal/${slug}`);
    }
  }

  if (missing.length > 0) {
    return {
      name: "legal-pages",
      status: "fail",
      detail: `Faltan páginas legales: ${missing.join(", ")}`,
    };
  }

  return {
    name: "legal-pages",
    status: "pass",
    detail: `Las ${LEGAL_SLUGS.length} rutas legales existen.`,
  };
}

function checkSecurityHeaders(rootDir) {
  const mjsPath = path.join(rootDir, "next.config.mjs");
  const tsPath = path.join(rootDir, "next.config.ts");
  const configPath = fs.existsSync(mjsPath) ? mjsPath : fs.existsSync(tsPath) ? tsPath : null;

  if (!configPath) {
    return {
      name: "security-headers",
      status: "fail",
      detail: "Falta next.config.mjs.",
    };
  }

  const content = stripComments(fs.readFileSync(configPath, "utf8"));
  const missing = [];

  if (!content.includes("Content-Security-Policy")) {
    missing.push("Content-Security-Policy");
  }
  if (!content.includes("X-Frame-Options") && !content.includes("frame-ancestors")) {
    missing.push("X-Frame-Options o frame-ancestors");
  }
  if (!content.includes("Referrer-Policy")) {
    missing.push("Referrer-Policy");
  }

  if (missing.length > 0) {
    return {
      name: "security-headers",
      status: "fail",
      detail: `Faltan cabeceras de seguridad en ${path.basename(configPath)}: ${missing.join(", ")}`,
    };
  }

  return {
    name: "security-headers",
    status: "pass",
    detail: `${path.basename(configPath)} define CSP, protección de framing y Referrer-Policy.`,
  };
}

function checkEditorialPunctuation(rootDir) {
  const violations = [];

  for (const relDir of PUNCTUATION_DIRS) {
    const absDir = path.join(rootDir, relDir);
    if (!fs.existsSync(absDir)) continue;
    const files = walkFiles(absDir, [".ts", ".tsx", ".css", ".mdx"], { skipTests: true });
    for (const filePath of files) {
      const clean = stripComments(fs.readFileSync(filePath, "utf8"));
      const lines = clean.split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (line.includes("\u2014") || line.includes("\u00b7")) {
          const relFile = path.relative(rootDir, filePath).replaceAll("\\", "/");
          violations.push(`${relFile}:${idx + 1}`);
        }
      });
    }
  }

  if (violations.length > 0) {
    return {
      name: "editorial-punctuation",
      status: "fail",
      detail: `Se encontró raya (—) o punto medio (·) en: ${violations.join(", ")}`,
    };
  }

  return {
    name: "editorial-punctuation",
    status: "pass",
    detail:
      "Sin rayas ni puntos medios en empresas, consejo-editorial, semanal, comunidad/asociaciones ni preparacion/ejercicios.",
  };
}

/**
 * Runs deterministic pre-launch verification checks against a Path repository root.
 * @param {string} rootDir
 * @param {Record<string, string | undefined>} [env]
 * @param {{ strict?: boolean }} [options]
 */
export function runLaunchChecks(rootDir, env = process.env, options = {}) {
  const strict = options.strict === true || env?.LAUNCH_CHECK === "1";

  const checks = [
    checkLegalPlaceholders(rootDir, env, strict),
    checkSecurityTxt(rootDir),
    checkSeoIndexing(rootDir, strict),
    checkAiActLabels(rootDir),
    checkLegalPages(rootDir),
    checkSecurityHeaders(rootDir),
    checkEditorialPunctuation(rootDir),
  ];

  const ok = checks.every((check) => check.status !== "fail");
  return { ok, checks };
}

function formatTable(checks) {
  const badgeWidth = 6;
  const nameWidth = Math.max(...checks.map((c) => c.name.length), 12);
  const lines = [
    `${"ESTADO".padEnd(badgeWidth)}  ${"COMPROBACIÓN".padEnd(nameWidth)}  DETALLE`,
    `${"-".repeat(badgeWidth)}  ${"-".repeat(nameWidth)}  ${"-".repeat(48)}`,
  ];

  for (const check of checks) {
    const badge = `[${check.status.toUpperCase()}]`;
    lines.push(`${badge.padEnd(badgeWidth)}  ${check.name.padEnd(nameWidth)}  ${check.detail}`);
  }
  return lines.join("\n");
}

function runCli() {
  const strict = process.argv.includes("--strict") || process.env.LAUNCH_CHECK === "1";
  const rootDir = process.cwd();
  const result = runLaunchChecks(rootDir, process.env, { strict });

  console.log(`Path launch check (modo: ${strict ? "strict" : "normal"})`);
  console.log("");
  console.log(formatTable(result.checks));
  console.log("");
  console.log(result.ok ? "Resultado: APTO (sin fallos)" : "Resultado: NO APTO (hay fallos)");

  process.exitCode = result.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}
