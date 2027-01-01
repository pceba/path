/**
 * Browser-local store for zero-AI solo question rehearsal self-assessments and bookmarks.
 * Uses `path:question-practice.v1` with CustomEvent + storage sync, safe SSR snapshots,
 * private-browsing try/catch guards, and corrupted-JSON sanitization.
 */

import { recordStudyActivity } from "@/lib/study/activity";

export const QUESTION_PRACTICE_KEY = "path:question-practice.v1";
export const QUESTION_PRACTICE_EVENT = "path:question-practice-change";
export const REVIEW_SCORE_THRESHOLD = 3.5;
export const MAX_OUTLINE_LENGTH = 4000;

export type QuestionPracticeRecord = {
  avgScore?: number;
  scores?: Record<string, number>;
  practicedAt?: string;
  attempts?: number;
  bookmarked?: boolean;
  outline?: string;
};

export type PracticedQuestionRecord = QuestionPracticeRecord & {
  avgScore: number;
  scores: Record<string, number>;
  practicedAt: string;
  attempts: number;
};

export type QuestionPracticeMap = Record<string, QuestionPracticeRecord>;

export type QuestionStatusFilter =
  "todas" | "sin-ensayar" | "por-repasar" | "ensayadas" | "guardadas";

export const QUESTION_STATUS_OPTIONS: readonly {
  id: QuestionStatusFilter;
  label: string;
}[] = [
  { id: "todas", label: "Todas" },
  { id: "sin-ensayar", label: "Sin ensayar" },
  { id: "por-repasar", label: "Por repasar" },
  { id: "ensayadas", label: "Ensayadas" },
  { id: "guardadas", label: "Guardadas" },
];

export type ReadinessSummary = {
  total: number;
  practiced: number;
  needsReview: number;
  bookmarked: number;
  percent: number;
};

const EMPTY_QUESTION_PRACTICE_MAP: QuestionPracticeMap = Object.freeze({});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function sanitizeScores(raw: unknown): Record<string, number> {
  if (!isRecord(raw)) return {};
  const clean: Record<string, number> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!key) continue;
    const n = Number(val);
    if (Number.isFinite(n) && n >= 1) {
      clean[key] = Math.min(5, Math.max(1, Math.round(n)));
    }
  }
  return clean;
}

function sanitizeOutline(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  if (trimmed.length === 0) return undefined;
  return trimmed.length > MAX_OUTLINE_LENGTH ? trimmed.slice(0, MAX_OUTLINE_LENGTH) : trimmed;
}

/** True when a record contains a valid saved self-assessment. */
export function isQuestionPracticed(
  record: QuestionPracticeRecord | undefined,
): record is PracticedQuestionRecord {
  return Boolean(
    record &&
    typeof record.avgScore === "number" &&
    Number.isFinite(record.avgScore) &&
    typeof record.practicedAt === "string" &&
    record.scores &&
    Object.keys(record.scores).length > 0,
  );
}

/** True when a question is bookmarked for later review. */
export function isQuestionBookmarked(record: QuestionPracticeRecord | undefined): boolean {
  return record?.bookmarked === true;
}

/** True when a practiced question has an average score strictly below 3.5 out of 5. */
export function isQuestionNeedsReview(record: QuestionPracticeRecord | undefined): boolean {
  return isQuestionPracticed(record) && record.avgScore < REVIEW_SCORE_THRESHOLD;
}

/** Checks whether a question matches the active local status filter. */
export function matchesQuestionStatus(
  questionId: string,
  status: QuestionStatusFilter,
  practiceMap: QuestionPracticeMap,
): boolean {
  const record = practiceMap[questionId];
  switch (status) {
    case "todas":
      return true;
    case "sin-ensayar":
      return !isQuestionPracticed(record);
    case "por-repasar":
      return isQuestionNeedsReview(record);
    case "ensayadas":
      return isQuestionPracticed(record);
    case "guardadas":
      return isQuestionBookmarked(record);
  }
}

/** Counts how many questions in `questionIds` belong to each local status filter. */
export function countByQuestionStatus(
  questionIds: readonly string[],
  practiceMap: QuestionPracticeMap,
): Record<QuestionStatusFilter, number> {
  const counts: Record<QuestionStatusFilter, number> = {
    todas: questionIds.length,
    "sin-ensayar": 0,
    "por-repasar": 0,
    ensayadas: 0,
    guardadas: 0,
  };
  for (const id of questionIds) {
    const record = practiceMap[id];
    if (isQuestionPracticed(record)) {
      counts.ensayadas += 1;
      if (record.avgScore < REVIEW_SCORE_THRESHOLD) {
        counts["por-repasar"] += 1;
      }
    } else {
      counts["sin-ensayar"] += 1;
    }
    if (isQuestionBookmarked(record)) {
      counts.guardadas += 1;
    }
  }
  return counts;
}

/** Computes readiness progress for the current server-filtered subset of questions. */
export function getReadinessSummary(
  questionIds: readonly string[],
  practiceMap: QuestionPracticeMap,
): ReadinessSummary {
  const counts = countByQuestionStatus(questionIds, practiceMap);
  const total = counts.todas;
  const practiced = counts.ensayadas;
  return {
    total,
    practiced,
    needsReview: counts["por-repasar"],
    bookmarked: counts.guardadas,
    percent: total > 0 ? Math.round((practiced / total) * 100) : 0,
  };
}

/** Parses and sanitizes persisted question rehearsal & bookmark JSON; malformed entries are dropped. */
export function parseQuestionPractice(raw: string | null | undefined): QuestionPracticeMap {
  if (!raw) return EMPTY_QUESTION_PRACTICE_MAP;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return EMPTY_QUESTION_PRACTICE_MAP;
  }
  if (!isRecord(parsed)) return EMPTY_QUESTION_PRACTICE_MAP;

  const clean: QuestionPracticeMap = {};
  for (const [questionId, entry] of Object.entries(parsed)) {
    if (!questionId || !isRecord(entry)) continue;
    const bookmarked = entry.bookmarked === true;
    const outline = sanitizeOutline(entry.outline);
    const scores = sanitizeScores(entry.scores);
    const values = Object.values(scores);
    const practicedAt =
      typeof entry.practicedAt === "string" && !Number.isNaN(Date.parse(entry.practicedAt))
        ? entry.practicedAt
        : null;

    if (values.length > 0 && practicedAt) {
      const attemptsNum = Number(entry.attempts);
      const attempts =
        Number.isFinite(attemptsNum) && attemptsNum >= 1 ? Math.floor(attemptsNum) : 1;
      const avgScore = roundOneDecimal(values.reduce((sum, n) => sum + n, 0) / values.length);
      const record: PracticedQuestionRecord = {
        avgScore,
        scores,
        practicedAt,
        attempts,
      };
      if (bookmarked) record.bookmarked = true;
      if (outline) record.outline = outline;
      clean[questionId] = record;
    } else if (bookmarked || outline) {
      const record: QuestionPracticeRecord = {};
      if (bookmarked) record.bookmarked = true;
      if (outline) record.outline = outline;
      clean[questionId] = record;
    }
  }
  return clean;
}

/** Formats an average score in Spanish decimal notation (e.g. 4.2 -> "4,2"). */
export function formatRehearsalScore(avgScore: number): string {
  if (!Number.isFinite(avgScore)) return "0,0";
  return roundOneDecimal(avgScore).toFixed(1).replace(".", ",");
}

let cachedRaw: string | null = null;
let cachedMap: QuestionPracticeMap = EMPTY_QUESTION_PRACTICE_MAP;

function readRawStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(QUESTION_PRACTICE_KEY);
  } catch {
    return null;
  }
}

function writePracticeMap(next: QuestionPracticeMap): void {
  if (typeof window === "undefined") return;
  const serialized = JSON.stringify(next);
  try {
    window.localStorage.setItem(QUESTION_PRACTICE_KEY, serialized);
    cachedRaw = serialized;
    cachedMap = next;
  } catch {
    cachedRaw = null;
    cachedMap = next;
  }
}

function emitChange(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(QUESTION_PRACTICE_EVENT));
  } catch {
    // Ignore environments without CustomEvent.
  }
}

export function getQuestionPracticeServerSnapshot(): QuestionPracticeMap {
  return EMPTY_QUESTION_PRACTICE_MAP;
}

export function getQuestionPracticeSnapshot(): QuestionPracticeMap {
  if (typeof window === "undefined") return EMPTY_QUESTION_PRACTICE_MAP;
  const raw = readRawStorage();
  if (raw === cachedRaw) return cachedMap;
  cachedRaw = raw;
  cachedMap = parseQuestionPractice(raw);
  return cachedMap;
}

export function subscribeQuestionPractice(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === QUESTION_PRACTICE_KEY) {
      listener();
    }
  };
  const onCustom = () => listener();

  window.addEventListener("storage", onStorage);
  window.addEventListener(QUESTION_PRACTICE_EVENT, onCustom);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(QUESTION_PRACTICE_EVENT, onCustom);
  };
}

/**
 * Saves one self-assessment for `questionId`, incrementing attempts, preserving any bookmark flag,
 * storing the rounded average, and updating or preserving the written outline.
 * Returns null if `scores` contains no valid ratings (1..5).
 */
export function saveQuestionPractice(
  questionId: string,
  scores: Record<string, number>,
  now: Date = new Date(),
  outline?: string,
): PracticedQuestionRecord | null {
  if (!questionId) return null;
  const cleanScores = sanitizeScores(scores);
  const values = Object.values(cleanScores);
  if (values.length === 0) return null;

  const current = getQuestionPracticeSnapshot();
  const prev = current[questionId];
  const record: PracticedQuestionRecord = {
    avgScore: roundOneDecimal(values.reduce((sum, n) => sum + n, 0) / values.length),
    scores: cleanScores,
    practicedAt: now.toISOString(),
    attempts: (prev?.attempts ?? 0) + 1,
  };
  if (isQuestionBookmarked(prev)) {
    record.bookmarked = true;
  }
  const cleanOutline =
    outline !== undefined ? sanitizeOutline(outline) : sanitizeOutline(prev?.outline);
  if (cleanOutline) {
    record.outline = cleanOutline;
  }

  const next: QuestionPracticeMap = {
    ...current,
    [questionId]: record,
  };

  if (typeof window !== "undefined") {
    writePracticeMap(next);
    recordStudyActivity();
    emitChange();
  }

  return record;
}

/**
 * Saves or clears the written outline for `questionId` without altering rubric scores or bookmarks.
 * Deletes the entry when clearing an outline leaves an unpracticed, unbookmarked question.
 * Returns the sanitized outline string, or null when cleared or invalid.
 */
export function saveQuestionOutline(questionId: string, rawOutline: string): string | null {
  if (!questionId) return null;
  const cleanOutline = sanitizeOutline(rawOutline);

  const current = getQuestionPracticeSnapshot();
  const prev = current[questionId];
  const next: QuestionPracticeMap = { ...current };

  if (cleanOutline) {
    next[questionId] = prev ? { ...prev, outline: cleanOutline } : { outline: cleanOutline };
  } else if (isQuestionPracticed(prev)) {
    const record: PracticedQuestionRecord = {
      avgScore: prev.avgScore,
      scores: prev.scores,
      practicedAt: prev.practicedAt,
      attempts: prev.attempts,
    };
    if (isQuestionBookmarked(prev)) {
      record.bookmarked = true;
    }
    next[questionId] = record;
  } else if (isQuestionBookmarked(prev)) {
    next[questionId] = { bookmarked: true };
  } else {
    if (!prev) return null;
    delete next[questionId];
  }

  if (typeof window !== "undefined") {
    writePracticeMap(next);
    emitChange();
  }

  return cleanOutline ?? null;
}

/**
 * Toggles the local bookmark flag for `questionId` without altering saved rehearsal scores or outlines.
 * Returns the new bookmarked state.
 */
export function toggleQuestionBookmark(questionId: string): boolean {
  if (!questionId) return false;

  const current = getQuestionPracticeSnapshot();
  const prev = current[questionId];
  const nextBookmarked = !isQuestionBookmarked(prev);
  const next: QuestionPracticeMap = { ...current };

  if (nextBookmarked) {
    next[questionId] = prev ? { ...prev, bookmarked: true } : { bookmarked: true };
  } else if (isQuestionPracticed(prev)) {
    const record: PracticedQuestionRecord = {
      avgScore: prev.avgScore,
      scores: prev.scores,
      practicedAt: prev.practicedAt,
      attempts: prev.attempts,
    };
    if (prev.outline) {
      record.outline = prev.outline;
    }
    next[questionId] = record;
  } else if (prev?.outline) {
    next[questionId] = { outline: prev.outline };
  } else {
    delete next[questionId];
  }

  if (typeof window !== "undefined") {
    writePracticeMap(next);
    emitChange();
  }

  return nextBookmarked;
}
