import type { Feedback } from "./feedback";
import { getModeMeta, MODE_META, type ModeId } from "./mode-meta";

/**
 * Practice history: one small record per finished session, kept in this browser only. It holds
 * scores, never the conversation or the key. Every read goes through `parseHistory`, so a hand-
 * edited or older value can never crash the page.
 */
export const HISTORY_KEY = "path.practice.history.v1";
/** Oldest entries fall off first; 60 sessions is far more than a trend needs. */
export const HISTORY_MAX = 60;
/** Character caps keep 60 sessions compact inside browser localStorage limits. */
export const HISTORY_SUMMARY_MAX = 240;
export const HISTORY_COMMENT_MAX = 180;
export const HISTORY_STEP_MAX = 140;
export const HISTORY_STEPS_MAX = 3;

export type HistoryEntry = {
  id: string;
  mode: ModeId;
  /** ISO 8601 timestamp. */
  date: string;
  /** Rubric criterion id → score 1-5. Only criteria the model actually rated. */
  scores: Record<string, number>;
  /** Active time of the session in seconds (the timer), or null if unknown. */
  seconds: number | null;
  /** How many answers the candidate gave. */
  turns: number;
  /** Optional bounded feedback summary (absent on older score-only entries). */
  summary?: string;
  /** Optional bounded per-criterion comments keyed by criterion id. */
  comments?: Record<string, string>;
  /** Optional bounded next-step takeaways (up to HISTORY_STEPS_MAX items). */
  nextSteps?: string[];
};

const MODE_IDS = new Set<string>(MODE_META.map((m) => m.id));

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function truncateText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  const compact = value.replace(/\s+/g, " ").trim();
  if (!compact) return "";
  if (compact.length <= max) return compact;
  return `${compact.slice(0, max - 1).trimEnd()}…`;
}

function parseEntry(raw: unknown): HistoryEntry | null {
  if (!isObject(raw)) return null;
  const { id, mode, date, scores, seconds, turns, summary, comments, nextSteps } = raw;
  if (typeof id !== "string" || !id) return null;
  if (typeof mode !== "string" || !MODE_IDS.has(mode)) return null;
  if (typeof date !== "string" || Number.isNaN(Date.parse(date))) return null;
  if (!isObject(scores)) return null;
  const known = new Set(getModeMeta(mode as ModeId).rubric.map((c) => c.id));
  const clean: Record<string, number> = {};
  for (const [k, v] of Object.entries(scores)) {
    if (!known.has(k)) continue;
    const n = Number(v);
    if (Number.isFinite(n) && n >= 1) clean[k] = Math.min(5, Math.round(n));
  }
  if (Object.keys(clean).length === 0) return null;

  const cleanSummary = truncateText(summary, HISTORY_SUMMARY_MAX);
  const cleanComments: Record<string, string> = {};
  if (isObject(comments)) {
    for (const [k, v] of Object.entries(comments)) {
      if (!known.has(k)) continue;
      const text = truncateText(v, HISTORY_COMMENT_MAX);
      if (text) cleanComments[k] = text;
    }
  }
  const cleanSteps = Array.isArray(nextSteps)
    ? nextSteps
        .map((s) => truncateText(s, HISTORY_STEP_MAX))
        .filter(Boolean)
        .slice(0, HISTORY_STEPS_MAX)
    : [];

  return {
    id,
    mode: mode as ModeId,
    date,
    scores: clean,
    seconds:
      typeof seconds === "number" && Number.isFinite(seconds) && seconds >= 0
        ? Math.round(seconds)
        : null,
    turns:
      typeof turns === "number" && Number.isFinite(turns) && turns >= 0 ? Math.floor(turns) : 0,
    ...(cleanSummary ? { summary: cleanSummary } : {}),
    ...(Object.keys(cleanComments).length > 0 ? { comments: cleanComments } : {}),
    ...(cleanSteps.length > 0 ? { nextSteps: cleanSteps } : {}),
  };
}

/** Parses the stored string into entries, oldest first. Anything invalid is dropped. */
export function parseHistory(raw: string | null | undefined): HistoryEntry[] {
  if (!raw) return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const seen = new Set<string>();
  const out: HistoryEntry[] = [];
  for (const item of data) {
    const e = parseEntry(item);
    if (!e || seen.has(e.id)) continue;
    seen.add(e.id);
    out.push(e);
  }
  out.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  return out.slice(-HISTORY_MAX);
}

export function serializeHistory(list: HistoryEntry[]): string {
  return JSON.stringify(list.slice(-HISTORY_MAX));
}

/** Builds the record for a finished session; null when the feedback rated nothing. */
export function makeEntry(
  mode: ModeId,
  feedback: Feedback,
  extra: { id: string; now: Date; seconds: number | null; turns: number },
): HistoryEntry | null {
  const scores: Record<string, number> = {};
  const comments: Record<string, string> = {};
  for (const c of feedback.criteria) {
    if (c.score >= 1) scores[c.id] = c.score;
    const comment = truncateText(c.comment, HISTORY_COMMENT_MAX);
    if (comment) comments[c.id] = comment;
  }
  if (Object.keys(scores).length === 0) return null;

  const summary = truncateText(feedback.summary, HISTORY_SUMMARY_MAX);
  const nextSteps = feedback.nextSteps
    .map((s) => truncateText(s, HISTORY_STEP_MAX))
    .filter(Boolean)
    .slice(0, HISTORY_STEPS_MAX);

  return {
    id: extra.id,
    mode,
    date: extra.now.toISOString(),
    scores,
    seconds: extra.seconds === null ? null : Math.max(0, Math.round(extra.seconds)),
    turns: extra.turns,
    ...(summary ? { summary } : {}),
    ...(Object.keys(comments).length > 0 ? { comments } : {}),
    ...(nextSteps.length > 0 ? { nextSteps } : {}),
  };
}

export function addEntry(list: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  return [...list.filter((e) => e.id !== entry.id), entry]
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    .slice(-HISTORY_MAX);
}

export function removeEntry(list: HistoryEntry[], id: string): HistoryEntry[] {
  return list.filter((e) => e.id !== id);
}

/** Mean of the rated criteria, one decimal. */
export function averageScore(entry: HistoryEntry): number {
  const v = Object.values(entry.scores);
  return Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10;
}

export type CriterionTrend = {
  id: string;
  label: string;
  /** Scores in chronological order (only sessions that rated this criterion). */
  scores: number[];
  latest: number;
  /** Difference between the latest score and the one before it; null on the first session. */
  delta: number | null;
};

/** Per-criterion trend for one mode. Empty when the mode has no sessions. */
export function trendFor(list: HistoryEntry[], mode: ModeId): CriterionTrend[] {
  const entries = list.filter((e) => e.mode === mode);
  if (entries.length === 0) return [];
  return getModeMeta(mode).rubric.flatMap((c) => {
    const scores = entries.flatMap((e) => (e.scores[c.id] ? [e.scores[c.id] as number] : []));
    if (scores.length === 0) return [];
    const latest = scores[scores.length - 1] as number;
    const prev = scores.length > 1 ? (scores[scores.length - 2] as number) : null;
    return [
      { id: c.id, label: c.label, scores, latest, delta: prev === null ? null : latest - prev },
    ];
  });
}

/** Modes that have at least one session, most recently practised first. */
export function practisedModes(list: HistoryEntry[]): ModeId[] {
  const last = new Map<ModeId, number>();
  for (const e of list) last.set(e.mode, Date.parse(e.date));
  return [...last.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m);
}
