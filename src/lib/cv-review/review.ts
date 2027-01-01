/**
 * The model's answer, validated. The prompt asks for JSON only; models sometimes add a code
 * fence or a sentence, so the first `{...}` block is taken. Anything missing or out of shape is
 * dropped, never invented, and `guia` is kept only if it is one of the pages we offered.
 */
import { SECTION_KEYS, type SectionId } from "./sections";

export type Level = "good" | "improve" | "missing";

export type ReviewRewrite = {
  before: string;
  after: string;
  why: string;
};

export type ReviewSection = {
  id: SectionId;
  level: Level | null;
  comment: string;
  fixes: string[];
  /** Optional before-and-after bullet rewrites (up to 2 per section). */
  rewrites?: ReviewRewrite[];
  /** Slug of a guide page we offered, or null. The UI turns it into a link. */
  guide: string | null;
};

export type JobMatch = {
  matchedRequirements: string[];
  missingKeywords: string[];
};

export type Review = {
  summary: string;
  sections: ReviewSection[];
  nextSteps: string[];
  jobMatch?: JobMatch;
};

export const LEVEL_LABELS: Record<Level, string> = {
  good: "Bien",
  improve: "Mejorable",
  missing: "Falta o poco claro",
};

const LEVEL_KEYS: Record<string, Level> = { bien: "good", mejorable: "improve", falta: "missing" };
const SLUG = /^[a-z0-9-]{1,40}$/;

const MAX_COMMENT = 700;
const MAX_FIX = 300;
const MAX_FIXES = 4;
const MAX_REWRITES = 2;
const MAX_REWRITE_BEFORE = 280;
const MAX_REWRITE_AFTER = 320;
const MAX_REWRITE_WHY = 240;
const MAX_STEPS = 3;
const MAX_TERM = 160;
const MAX_MATCHED = 6;
const MAX_MISSING = 8;

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function strings(value: unknown, max: number, count: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => text(v, max))
    .filter(Boolean)
    .slice(0, count);
}

function uniqueStrings(value: unknown, max: number, count: number): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const cleaned = text(item, max);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= count) break;
  }
  return out;
}

function parseRewrites(
  value: unknown,
  keys: { before: string; after: string; why: string },
): ReviewRewrite[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out: ReviewRewrite[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) continue;
    const r = item as Record<string, unknown>;
    const before = text(r[keys.before], MAX_REWRITE_BEFORE);
    const after = text(r[keys.after], MAX_REWRITE_AFTER);
    const why = text(r[keys.why], MAX_REWRITE_WHY);
    if (!before || !after || !why) continue;
    out.push({ before, after, why });
    if (out.length >= MAX_REWRITES) break;
  }
  return out.length > 0 ? out : undefined;
}

function parseJobMatch(
  value: unknown,
  matchedKey: string,
  missingKey: string,
): JobMatch | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const o = value as Record<string, unknown>;
  const matchedRequirements = uniqueStrings(o[matchedKey], MAX_TERM, MAX_MATCHED);
  const missingKeywords = uniqueStrings(o[missingKey], MAX_TERM, MAX_MISSING);
  if (matchedRequirements.length === 0 && missingKeywords.length === 0) return undefined;
  return { matchedRequirements, missingKeywords };
}

function extractJson(raw: string): unknown {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no json");
  return JSON.parse(raw.slice(start, end + 1));
}

/**
 * Validates the model's reply. `asked` are the sections we sent: an answer about a section we did
 * not send is dropped, and a repeated section keeps its first entry. Returns null when nothing
 * usable came back (the UI then shows the raw text).
 */
export function parseReview(
  raw: string,
  asked: readonly SectionId[],
  allowedGuides: ReadonlySet<string>,
): Review | null {
  let parsed: unknown;
  try {
    parsed = extractJson(raw);
  } catch {
    return null;
  }
  const o = (typeof parsed === "object" && parsed !== null ? parsed : {}) as Record<
    string,
    unknown
  >;
  const list = Array.isArray(o.secciones) ? (o.secciones as unknown[]) : [];

  const sections: ReviewSection[] = [];
  for (const item of list) {
    const s = (typeof item === "object" && item !== null ? item : {}) as Record<string, unknown>;
    const id = typeof s.id === "string" ? SECTION_KEYS[s.id.trim().toLowerCase()] : undefined;
    if (!id || !asked.includes(id) || sections.some((x) => x.id === id)) continue;
    const guide = typeof s.guia === "string" ? s.guia.trim() : "";
    const comment = text(s.comentario, MAX_COMMENT);
    const fixes = strings(s.mejoras, MAX_FIX, MAX_FIXES);
    const rewrites = parseRewrites(s.reescrituras, {
      before: "antes",
      after: "despues",
      why: "motivo",
    });
    if (!comment && fixes.length === 0 && !rewrites) continue;
    const section: ReviewSection = {
      id,
      level:
        typeof s.nivel === "string" ? (LEVEL_KEYS[s.nivel.trim().toLowerCase()] ?? null) : null,
      comment,
      fixes,
      guide: allowedGuides.has(guide) ? guide : null,
    };
    if (rewrites) section.rewrites = rewrites;
    sections.push(section);
  }
  if (sections.length === 0) return null;
  // Show them in the order we sent them, whatever order the model used.
  sections.sort((a, b) => asked.indexOf(a.id) - asked.indexOf(b.id));
  const jobMatch = parseJobMatch(
    o.ajuste_oferta,
    "requisitos_cubiertos",
    "palabras_clave_faltantes",
  );
  const result: Review = {
    summary: text(o.resumen, MAX_COMMENT),
    sections,
    nextSteps: strings(o.siguientes_pasos, MAX_FIX, MAX_STEPS),
  };
  if (jobMatch) result.jobMatch = jobMatch;
  return result;
}

/** Re-validates a review read back from storage (our own shape, not the model's). */
export function sanitizeReview(value: unknown): Review | null {
  if (typeof value !== "object" || value === null) return null;
  const o = value as Record<string, unknown>;
  const ids = new Set<string>(Object.values(SECTION_KEYS));
  const sections: ReviewSection[] = [];
  for (const item of Array.isArray(o.sections) ? o.sections : []) {
    const s = (typeof item === "object" && item !== null ? item : {}) as Record<string, unknown>;
    if (typeof s.id !== "string" || !ids.has(s.id)) continue;
    const level =
      typeof s.level === "string" && s.level in LEVEL_LABELS ? (s.level as Level) : null;
    const guide = typeof s.guide === "string" && SLUG.test(s.guide) ? s.guide : null;
    const comment = text(s.comment, MAX_COMMENT);
    const fixes = strings(s.fixes, MAX_FIX, MAX_FIXES);
    const rewrites = parseRewrites(s.rewrites, { before: "before", after: "after", why: "why" });
    if (!comment && fixes.length === 0 && !rewrites) continue;
    const section: ReviewSection = { id: s.id as SectionId, level, comment, fixes, guide };
    if (rewrites) section.rewrites = rewrites;
    sections.push(section);
  }
  if (sections.length === 0) return null;
  const jobMatch = parseJobMatch(o.jobMatch, "matchedRequirements", "missingKeywords");
  const result: Review = {
    summary: text(o.summary, MAX_COMMENT),
    sections,
    nextSteps: strings(o.nextSteps, MAX_FIX, MAX_STEPS),
  };
  if (jobMatch) result.jobMatch = jobMatch;
  return result;
}
