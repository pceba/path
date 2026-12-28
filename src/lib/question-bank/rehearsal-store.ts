/**
 * Browser-local store for zero-AI solo question rehearsal self-assessments.
 * Uses `path:question-practice.v1` with CustomEvent + storage sync, safe SSR snapshots,
 * private-browsing try/catch guards, and corrupted-JSON sanitization.
 */

import { recordStudyActivity } from "@/lib/study/activity";

export const QUESTION_PRACTICE_KEY = "path:question-practice.v1";
export const QUESTION_PRACTICE_EVENT = "path:question-practice-change";

export type QuestionPracticeRecord = {
  avgScore: number;
  scores: Record<string, number>;
  practicedAt: string;
  attempts: number;
};

export type QuestionPracticeMap = Record<string, QuestionPracticeRecord>;

export const EMPTY_QUESTION_PRACTICE_MAP: QuestionPracticeMap = Object.freeze({});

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

/** Parses and sanitizes persisted question rehearsal JSON; malformed entries are dropped. */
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
    const scores = sanitizeScores(entry.scores);
    const values = Object.values(scores);
    if (values.length === 0) continue;

    const practicedAt =
      typeof entry.practicedAt === "string" && !Number.isNaN(Date.parse(entry.practicedAt))
        ? entry.practicedAt
        : null;
    if (!practicedAt) continue;

    const attemptsNum = Number(entry.attempts);
    const attempts = Number.isFinite(attemptsNum) && attemptsNum >= 1 ? Math.floor(attemptsNum) : 1;

    const avgScore = roundOneDecimal(values.reduce((sum, n) => sum + n, 0) / values.length);
    clean[questionId] = {
      avgScore,
      scores,
      practicedAt,
      attempts,
    };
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
 * Saves one self-assessment for `questionId`, incrementing attempts and storing the rounded average.
 * Returns null if `scores` contains no valid ratings (1..5).
 */
export function saveQuestionPractice(
  questionId: string,
  scores: Record<string, number>,
  now: Date = new Date(),
): QuestionPracticeRecord | null {
  if (!questionId) return null;
  const cleanScores = sanitizeScores(scores);
  const values = Object.values(cleanScores);
  if (values.length === 0) return null;

  const current = getQuestionPracticeSnapshot();
  const prev = current[questionId];
  const record: QuestionPracticeRecord = {
    avgScore: roundOneDecimal(values.reduce((sum, n) => sum + n, 0) / values.length),
    scores: cleanScores,
    practicedAt: now.toISOString(),
    attempts: (prev?.attempts ?? 0) + 1,
  };

  const next: QuestionPracticeMap = {
    ...current,
    [questionId]: record,
  };

  if (typeof window !== "undefined") {
    const serialized = JSON.stringify(next);
    try {
      window.localStorage.setItem(QUESTION_PRACTICE_KEY, serialized);
      cachedRaw = serialized;
      cachedMap = next;
    } catch {
      cachedRaw = null;
      cachedMap = next;
    }
    recordStudyActivity();
    emitChange();
  }

  return record;
}

/** Removes either one question's rehearsal record or the entire rehearsal map. */
export function clearQuestionPractice(questionId?: string): void {
  if (!questionId) {
    cachedRaw = null;
    cachedMap = EMPTY_QUESTION_PRACTICE_MAP;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(QUESTION_PRACTICE_KEY);
      } catch {
        // Ignore private browsing storage errors.
      }
      emitChange();
    }
    return;
  }

  const current = getQuestionPracticeSnapshot();
  if (!(questionId in current)) return;
  const next: QuestionPracticeMap = { ...current };
  delete next[questionId];

  if (typeof window !== "undefined") {
    const serialized = JSON.stringify(next);
    try {
      if (Object.keys(next).length === 0) {
        window.localStorage.removeItem(QUESTION_PRACTICE_KEY);
        cachedRaw = null;
        cachedMap = EMPTY_QUESTION_PRACTICE_MAP;
      } else {
        window.localStorage.setItem(QUESTION_PRACTICE_KEY, serialized);
        cachedRaw = serialized;
        cachedMap = next;
      }
    } catch {
      cachedRaw = null;
      cachedMap = next;
    }
    emitChange();
  }
}
