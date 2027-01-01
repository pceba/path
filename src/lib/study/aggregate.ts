/**
 * Pure aggregator across all 11 browser-local Path study stores.
 *
 * Self-contained by design: defines strict, zero-dependency parsers directly here so the
 * study cockpit and returning-learner badges never crash on corrupted JSON, missing keys,
 * or private browsing restrictions.
 */

import {
  getIndustryMeta,
  INDUSTRY_META,
  pageHref,
  SECTION_SLUGS,
  SECTION_TITLES,
  type IndustrySlug,
} from "../../../content/catalog-meta";
import {
  activeDaysLast7,
  computeStudyStreak,
  generateStudyPlan,
  isValidIndustrySlug,
  isValidIsoDate,
  isValidStudyHorizon,
  parseStudyActivity,
  parseStudyPlan,
  STUDY_ACTIVITY_KEY,
  STUDY_PLAN_KEY,
  STUDY_WATCHED_EVENTS,
  toLocalIsoDate,
  type StorageLike,
  type StudyPlanState,
} from "./planner";

export const ALL_STUDY_KEYS = {
  guideRead: "path:guide-read",
  exerciseDone: "path:exercise-done.v1",
  flashcards: "path:flashcards.v1",
  mathDrill: "path:math-drill.v1",
  exhibitDrill: "path.exhibit-drill.v1",
  studyNotes: "path:study-notes.v1",
  quickCheck: "path:quick-check.v1",
  studyPlan: STUDY_PLAN_KEY,
  studyActivity: STUDY_ACTIVITY_KEY,
  questionPractice: "path:question-practice.v1",
  practiceHistory: "path.practice.history.v1",
} as const;

export const STUDY_STORAGE_KEY_LIST: readonly string[] = Object.values(ALL_STUDY_KEYS);

type StorageSource = StorageLike | Record<string, string | null | undefined>;

type IndustryStudyProgress = {
  slug: IndustrySlug;
  title: string;
  short: string;
  readCount: number;
  totalCount: number;
  readSlugs: readonly string[];
  simulatorDone: boolean;
  readinessPct: number;
  nextChapterHref: string | null;
  nextChapterTitle: string | null;
  exerciseHref: string;
};

type SavedChapterEntry = {
  key: string;
  bookmarked: boolean;
  note: string;
  title: string;
  href: string;
  updatedAt: string;
};

export type MathDrillCategorySlug = "margenes" | "crecimiento" | "breakeven" | "estimacion";

export type MathCategorySummary = {
  category: MathDrillCategorySlug;
  label: string;
  attempted: number;
  correct: number;
  accuracyPct: number;
  avgPaceSec: number | null;
};

type GymStats = {
  mathBestStreak: number;
  mathBestSprint: number;
  mathTotalAttempted: number;
  mathTotalCorrect: number;
  mathByCategory?: MathCategorySummary[];
  mathWeakestCategory?: MathCategorySummary | null;
  exhibitMastered: number;
  exhibitRounds: number;
  flashcardsMastered: number;
  flashcardsReviewed: number;
  questionsPracticed: number;
  aiPracticeSessions: number;
};

type ResumeTarget = {
  title: string;
  subtitle: string;
  href: string;
  label: string;
  eyebrow: string;
};

export type StudySnapshot = {
  totalChaptersRead: number;
  totalChapters: number;
  simulatorsDone: number;
  totalSimulators: number;
  streakDays: number;
  activeLast7: number;
  reviewQueueCount: number;
  hasAnyProgress: boolean;
  byIndustry: IndustryStudyProgress[];
  savedChapters: SavedChapterEntry[];
  gym: GymStats;
  plan: StudyPlanState | null;
  resumeTarget: ResumeTarget | null;
};

export type StudyDataBackup = {
  version: 1;
  exportedAt: string;
  keys: Record<string, unknown>;
};

export type StudyBackupSummary = {
  exportedAt: string;
  chaptersRead: number;
  simulatorsDone: number;
  notesCount: number;
  planIndustry: IndustrySlug | null;
  populatedKeyCount: number;
};

export type StudyBackupValidationResult =
  | {
      ok: true;
      backup: StudyDataBackup;
      summary: StudyBackupSummary;
    }
  | {
      ok: false;
      error: string;
    };

export type ImportStudyDataResult =
  | {
      ok: true;
      summary: StudyBackupSummary;
    }
  | {
      ok: false;
      error: string;
    };

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const VALID_SECTIONS = new Set<string>(SECTION_SLUGS);
const ALLOWED_BACKUP_TOP_KEYS = new Set(["version", "exportedAt", "keys"]);
const ALLOWED_STUDY_KEY_SET = new Set<string>(STUDY_STORAGE_KEY_LIST);

function isSafeKey(key: string): boolean {
  return key.length > 0 && !UNSAFE_KEYS.has(key);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toNonNegInt(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  return Math.floor(value);
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isStorageLike(source: StorageSource): source is StorageLike {
  return typeof (source as StorageLike).getItem === "function";
}

function readRaw(source: StorageSource | null, key: string): string | null {
  if (!source) return null;
  try {
    if (isStorageLike(source)) {
      return source.getItem(key);
    }
    const value = source[key];
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

function safeJsonParse(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function parseGuideRead(raw: string | null): Record<string, string[]> {
  const parsed = safeJsonParse(raw);
  if (!isPlainObject(parsed)) return {};
  const out: Record<string, string[]> = {};
  for (const [industry, value] of Object.entries(parsed)) {
    if (!isSafeKey(industry) || !isValidIndustrySlug(industry) || !Array.isArray(value)) continue;
    const seen = new Set<string>();
    const chapters: string[] = [];
    for (const item of value) {
      if (typeof item === "string" && VALID_SECTIONS.has(item) && !seen.has(item)) {
        seen.add(item);
        chapters.push(item);
      }
    }
    if (chapters.length > 0) out[industry] = chapters;
  }
  return out;
}

function parseExerciseDone(raw: string | null): IndustrySlug[] {
  const parsed = safeJsonParse(raw);
  if (!Array.isArray(parsed)) return [];
  const seen = new Set<IndustrySlug>();
  const out: IndustrySlug[] = [];
  for (const item of parsed) {
    if (isValidIndustrySlug(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

type ParsedFlashcards = {
  mastered: number;
  reviewed: number;
  due: number;
  totalEntries: number;
};

function parseFlashcards(raw: string | null, nowMs: number): ParsedFlashcards {
  const parsed = safeJsonParse(raw);
  if (!isPlainObject(parsed)) return { mastered: 0, reviewed: 0, due: 0, totalEntries: 0 };

  let mastered = 0;
  let reviewed = 0;
  let due = 0;
  let totalEntries = 0;

  for (const [key, value] of Object.entries(parsed)) {
    if (!isSafeKey(key) || !isPlainObject(value)) continue;
    const box = typeof value.box === "number" && Number.isFinite(value.box) ? value.box : null;
    const dueAt =
      typeof value.dueAt === "number" && Number.isFinite(value.dueAt) ? value.dueAt : null;
    const reviews =
      typeof value.reviews === "number" && Number.isFinite(value.reviews) && value.reviews >= 0
        ? Math.floor(value.reviews)
        : null;
    const explicitMastered = typeof value.mastered === "boolean" ? value.mastered : null;

    if (box === null && dueAt === null && reviews === null && explicitMastered === null) continue;
    totalEntries += 1;

    const isMastered = explicitMastered === true || (box !== null && box >= 3);
    if (isMastered) mastered += 1;

    if ((reviews !== null && reviews > 0) || (reviews === null && (box !== null || isMastered))) {
      reviewed += 1;
    }

    if (!isMastered && dueAt !== null && dueAt <= nowMs) {
      due += 1;
    }
  }

  return { mastered, reviewed, due, totalEntries };
}

const MATH_CATEGORY_ORDER: readonly MathDrillCategorySlug[] = [
  "margenes",
  "crecimiento",
  "breakeven",
  "estimacion",
];

const MATH_CATEGORY_LABELS: Record<MathDrillCategorySlug, string> = {
  margenes: "Márgenes",
  crecimiento: "Crecimiento",
  breakeven: "Punto de equilibrio",
  estimacion: "Estimación",
};

const VALID_MATH_CATEGORIES = new Set<string>(MATH_CATEGORY_ORDER);

type ParsedMathDrill = {
  bestStreak: number;
  bestSprintScore: number;
  totalAttempted: number;
  totalCorrect: number;
  byCategory: MathCategorySummary[];
  weakestCategory: MathCategorySummary | null;
};

function parseMathDrill(raw: string | null): ParsedMathDrill {
  const parsed = safeJsonParse(raw);
  if (!isPlainObject(parsed)) {
    return {
      bestStreak: 0,
      bestSprintScore: 0,
      totalAttempted: 0,
      totalCorrect: 0,
      byCategory: [],
      weakestCategory: null,
    };
  }
  const totalAttempted = toNonNegInt(parsed.totalAttempted);
  const totalCorrect = Math.min(toNonNegInt(parsed.totalCorrect), totalAttempted || Infinity);

  const byCategory: MathCategorySummary[] = [];
  if (isPlainObject(parsed.byCategory)) {
    for (const cat of MATH_CATEGORY_ORDER) {
      if (!Object.prototype.hasOwnProperty.call(parsed.byCategory, cat)) continue;
      const entry = parsed.byCategory[cat];
      if (!isPlainObject(entry)) continue;
      const attempted = toNonNegInt(entry.attempted);
      if (attempted <= 0) continue;
      const correct = Math.min(attempted, toNonNegInt(entry.correct));
      const totalMs = toNonNegInt(entry.totalMs);
      const accuracyPct = Math.round((correct / attempted) * 100);
      const avgPaceSec = totalMs > 0 ? Math.round((totalMs / attempted / 1000) * 10) / 10 : null;
      byCategory.push({
        category: cat,
        label: MATH_CATEGORY_LABELS[cat],
        attempted,
        correct,
        accuracyPct,
        avgPaceSec,
      });
    }
  }

  let weakestCategory: MathCategorySummary | null = null;
  for (const item of byCategory) {
    if (!weakestCategory) {
      weakestCategory = item;
      continue;
    }
    const itemRatio = item.correct / item.attempted;
    const weakRatio = weakestCategory.correct / weakestCategory.attempted;
    if (
      itemRatio < weakRatio - 1e-9 ||
      (Math.abs(itemRatio - weakRatio) <= 1e-9 &&
        (item.avgPaceSec ?? 0) > (weakestCategory.avgPaceSec ?? 0))
    ) {
      weakestCategory = item;
    }
  }

  return {
    bestStreak: toNonNegInt(parsed.bestStreak),
    bestSprintScore: toNonNegInt(parsed.bestSprintScore),
    totalAttempted,
    totalCorrect: Number.isFinite(totalCorrect) ? totalCorrect : 0,
    byCategory,
    weakestCategory,
  };
}

type ParsedExhibitDrill = {
  masteredIds: string[];
  roundsCompleted: number;
};

function parseExhibitDrill(raw: string | null): ParsedExhibitDrill {
  const parsed = safeJsonParse(raw);
  if (!isPlainObject(parsed)) return { masteredIds: [], roundsCompleted: 0 };
  const seen = new Set<string>();
  const masteredIds: string[] = [];
  if (Array.isArray(parsed.masteredIds)) {
    for (const item of parsed.masteredIds) {
      if (typeof item === "string" && item.trim().length > 0 && !seen.has(item)) {
        seen.add(item);
        masteredIds.push(item);
      }
    }
  }
  return {
    masteredIds,
    roundsCompleted: toNonNegInt(parsed.roundsCompleted),
  };
}

function sanitizeInternalHref(href: unknown): string {
  if (typeof href === "string" && href.startsWith("/") && !href.startsWith("//")) {
    return href;
  }
  return "/industrias";
}

function parseStudyNotes(raw: string | null): SavedChapterEntry[] {
  const parsed = safeJsonParse(raw);
  if (!isPlainObject(parsed)) return [];
  const entries: SavedChapterEntry[] = [];

  for (const [key, value] of Object.entries(parsed)) {
    if (!isSafeKey(key) || !isPlainObject(value)) continue;
    const bookmarked = value.bookmarked === true;
    const note = typeof value.note === "string" ? value.note.trim() : "";
    if (!bookmarked && note.length === 0) continue;

    const title =
      typeof value.title === "string" && value.title.trim().length > 0 ? value.title.trim() : key;
    const href = sanitizeInternalHref(value.href);
    const updatedAt =
      typeof value.updatedAt === "string" && !Number.isNaN(Date.parse(value.updatedAt))
        ? value.updatedAt
        : "";

    entries.push({ key, bookmarked, note, title, href, updatedAt });
  }

  entries.sort((a, b) => {
    const timeA = a.updatedAt ? Date.parse(a.updatedAt) : 0;
    const timeB = b.updatedAt ? Date.parse(b.updatedAt) : 0;
    if (timeB !== timeA) return timeB - timeA;
    return a.title.localeCompare(b.title, "es");
  });

  return entries;
}

type ParsedQuickCheck = {
  mastered: number;
  review: number;
};

function parseQuickCheck(raw: string | null): ParsedQuickCheck {
  const parsed = safeJsonParse(raw);
  if (!isPlainObject(parsed)) return { mastered: 0, review: 0 };
  let mastered = 0;
  let review = 0;
  for (const [key, value] of Object.entries(parsed)) {
    if (!isSafeKey(key)) continue;
    if (value === "mastered") mastered += 1;
    else if (value === "review") review += 1;
  }
  return { mastered, review };
}

type ParsedQuestionPractice = {
  practicedCount: number;
  pendingReviewCount: number;
};

function parseQuestionPractice(raw: string | null): ParsedQuestionPractice {
  const parsed = safeJsonParse(raw);
  if (!isPlainObject(parsed)) return { practicedCount: 0, pendingReviewCount: 0 };

  let practicedCount = 0;
  let pendingReviewCount = 0;

  for (const [key, value] of Object.entries(parsed)) {
    if (!isSafeKey(key) || !isPlainObject(value)) continue;
    const attempts = toNonNegInt(value.attempts);
    const avgScore =
      typeof value.avgScore === "number" && Number.isFinite(value.avgScore) ? value.avgScore : null;
    const hasScores = isPlainObject(value.scores) && Object.keys(value.scores).length > 0;
    if (attempts === 0 && avgScore === null && !hasScores) continue;

    practicedCount += 1;
    if (avgScore !== null && avgScore > 0 && avgScore < 3) {
      pendingReviewCount += 1;
    }
  }

  return { practicedCount, pendingReviewCount };
}

function parsePracticeHistoryCount(raw: string | null): number {
  const parsed = safeJsonParse(raw);
  if (!Array.isArray(parsed)) return 0;
  let count = 0;
  const seen = new Set<string>();
  for (const item of parsed) {
    if (!isPlainObject(item)) continue;
    if (typeof item.id !== "string" || item.id.length === 0 || seen.has(item.id)) continue;
    if (typeof item.mode !== "string" || item.mode.length === 0) continue;
    if (!isPlainObject(item.scores)) continue;
    seen.add(item.id);
    count += 1;
  }
  return count;
}

function computeReadinessPct(
  readCount: number,
  totalCount: number,
  simulatorDone: boolean,
): number {
  const chapterShare = totalCount > 0 ? (readCount / totalCount) * 70 : 0;
  const simulatorShare = simulatorDone ? 30 : 0;
  return Math.min(100, Math.max(0, Math.round(chapterShare + simulatorShare)));
}

function computeResumeTarget(params: {
  hasAnyProgress: boolean;
  plan: StudyPlanState | null;
  byIndustry: readonly IndustryStudyProgress[];
  reviewQueueCount: number;
  savedChapters: readonly SavedChapterEntry[];
}): ResumeTarget | null {
  const { hasAnyProgress, plan, byIndustry, reviewQueueCount, savedChapters } = params;
  if (!hasAnyProgress) return null;

  // 1. Active study plan with an unchecked task.
  if (plan) {
    const phases = generateStudyPlan(plan.industry, plan.horizon);
    const doneSet = new Set(plan.completedTaskIds);
    for (const phase of phases) {
      const nextTask = phase.tasks.find((task) => !doneSet.has(task.id));
      if (nextTask) {
        const industryTitle = getIndustryMeta(plan.industry)?.title ?? plan.industry;
        return {
          eyebrow: "Siguiente paso de tu plan",
          title: nextTask.title,
          subtitle: `${industryTitle}: ${nextTask.detail}`,
          href: nextTask.href,
          label: "Continuar plan",
        };
      }
    }
  }

  // 2. Most-progressed industry guide that still has unread chapters.
  let bestReading: IndustryStudyProgress | null = null;
  for (const item of byIndustry) {
    if (item.readCount > 0 && item.readCount < item.totalCount && item.nextChapterHref) {
      if (!bestReading || item.readCount > bestReading.readCount) {
        bestReading = item;
      }
    }
  }
  if (bestReading && bestReading.nextChapterHref && bestReading.nextChapterTitle) {
    return {
      eyebrow: "Retoma tu guía",
      title: `${bestReading.title}: ${bestReading.nextChapterTitle}`,
      subtitle: `Llevas ${bestReading.readCount} de ${bestReading.totalCount} capítulos leídos.`,
      href: bestReading.nextChapterHref,
      label: "Seguir leyendo",
    };
  }

  // 3. Finished all chapters of an industry but simulator still pending.
  const readyForSim = byIndustry.find(
    (item) => item.readCount === item.totalCount && !item.simulatorDone,
  );
  if (readyForSim) {
    return {
      eyebrow: "Completa el ejercicio",
      title: `Simulador de ${readyForSim.title}`,
      subtitle: "Has completado los 10 capítulos de esta guía. Ponlos a prueba con el caso guiado.",
      href: readyForSim.exerciseHref,
      label: "Abrir simulador",
    };
  }

  // 4. Review queue items (quick-checks marked "review", due flashcards, low-score questions).
  if (reviewQueueCount > 0) {
    return {
      eyebrow: "Repasos pendientes",
      title:
        reviewQueueCount === 1
          ? "Tienes 1 repaso pendiente"
          : `Tienes ${reviewQueueCount} repasos pendientes`,
      subtitle: "Refuerza los puntos marcados para repasar antes de tu próxima entrevista.",
      href: "/preparacion/ejercicios",
      label: "Ir a ejercicios",
    };
  }

  // 5. Most recently saved chapter or note.
  const latestSaved = savedChapters[0];
  if (latestSaved) {
    return {
      eyebrow: "Capítulo guardado",
      title: latestSaved.title,
      subtitle: latestSaved.note
        ? "Tienes apuntes personales guardados en este capítulo."
        : "Guardado en tu lista local de estudio.",
      href: latestSaved.href,
      label: "Abrir capítulo",
    };
  }

  // 6. Fallback when user has gym, question practice, or AI history only.
  return {
    eyebrow: "Sigue practicando",
    title: "Gimnasio de ejercicios sin IA",
    subtitle:
      "Mantén el ritmo con cálculo mental, lectura de gráficos y simuladores por industria.",
    href: "/preparacion/ejercicios",
    label: "Abrir ejercicios",
  };
}

/**
 * Pure snapshot aggregator reading all 11 localStorage study stores.
 * Pass `source` in tests for zero-mock purity; omit in browser code to read `window.localStorage`.
 */
export function aggregateStudyState(
  source?: StorageSource,
  options?: { todayIso?: string; nowMs?: number },
): StudySnapshot {
  const store: StorageSource | null = source ?? getBrowserStorage();
  const todayIso = options?.todayIso ?? toLocalIsoDate();
  const nowMs = options?.nowMs ?? Date.now();

  const guideRead = parseGuideRead(readRaw(store, ALL_STUDY_KEYS.guideRead));
  const exerciseDone = parseExerciseDone(readRaw(store, ALL_STUDY_KEYS.exerciseDone));
  const doneSet = new Set<IndustrySlug>(exerciseDone);
  const flashcards = parseFlashcards(readRaw(store, ALL_STUDY_KEYS.flashcards), nowMs);
  const mathDrill = parseMathDrill(readRaw(store, ALL_STUDY_KEYS.mathDrill));
  const exhibitDrill = parseExhibitDrill(readRaw(store, ALL_STUDY_KEYS.exhibitDrill));
  const savedChapters = parseStudyNotes(readRaw(store, ALL_STUDY_KEYS.studyNotes));
  const quickCheck = parseQuickCheck(readRaw(store, ALL_STUDY_KEYS.quickCheck));
  const plan = parseStudyPlan(readRaw(store, ALL_STUDY_KEYS.studyPlan));
  const activityDates = parseStudyActivity(readRaw(store, ALL_STUDY_KEYS.studyActivity));
  const questionPractice = parseQuestionPractice(readRaw(store, ALL_STUDY_KEYS.questionPractice));
  const aiPracticeSessions = parsePracticeHistoryCount(
    readRaw(store, ALL_STUDY_KEYS.practiceHistory),
  );

  let totalChaptersRead = 0;
  let totalChapters = 0;

  const byIndustry: IndustryStudyProgress[] = INDUSTRY_META.map((industry) => {
    const readSlugs = guideRead[industry.slug] ?? [];
    const readSet = new Set(readSlugs);
    const totalCount = SECTION_SLUGS.length;
    const orderedReadSlugs = SECTION_SLUGS.filter((slug) => readSet.has(slug));
    const readCount = orderedReadSlugs.length;
    const simulatorDone = doneSet.has(industry.slug);
    const nextSectionSlug = SECTION_SLUGS.find((slug) => !readSet.has(slug));

    totalChaptersRead += readCount;
    totalChapters += totalCount;

    return {
      slug: industry.slug,
      title: industry.title,
      short: industry.short ?? industry.title,
      readCount,
      totalCount,
      readSlugs: orderedReadSlugs,
      simulatorDone,
      readinessPct: computeReadinessPct(readCount, totalCount, simulatorDone),
      nextChapterHref: nextSectionSlug ? pageHref(industry.slug, nextSectionSlug) : null,
      nextChapterTitle: nextSectionSlug ? SECTION_TITLES[nextSectionSlug] : null,
      exerciseHref: pageHref(industry.slug, "ejercicio"),
    };
  });

  const streakDays = computeStudyStreak(activityDates, todayIso);
  const activeLast7 = activeDaysLast7(activityDates, todayIso);
  const reviewQueueCount = quickCheck.review + flashcards.due + questionPractice.pendingReviewCount;

  const gym: GymStats = {
    mathBestStreak: mathDrill.bestStreak,
    mathBestSprint: mathDrill.bestSprintScore,
    mathTotalAttempted: mathDrill.totalAttempted,
    mathTotalCorrect: mathDrill.totalCorrect,
    ...(mathDrill.byCategory.length > 0
      ? {
          mathByCategory: mathDrill.byCategory,
          mathWeakestCategory: mathDrill.weakestCategory,
        }
      : {}),
    exhibitMastered: exhibitDrill.masteredIds.length,
    exhibitRounds: exhibitDrill.roundsCompleted,
    flashcardsMastered: flashcards.mastered,
    flashcardsReviewed: flashcards.reviewed,
    questionsPracticed: questionPractice.practicedCount,
    aiPracticeSessions,
  };

  const hasGymProgress =
    gym.mathTotalAttempted > 0 ||
    gym.mathBestStreak > 0 ||
    gym.mathBestSprint > 0 ||
    gym.exhibitMastered > 0 ||
    gym.exhibitRounds > 0 ||
    gym.flashcardsReviewed > 0 ||
    gym.flashcardsMastered > 0 ||
    gym.questionsPracticed > 0 ||
    gym.aiPracticeSessions > 0;

  const hasPlanProgress = Boolean(plan && plan.completedTaskIds.length > 0);

  const hasAnyProgress =
    totalChaptersRead > 0 ||
    exerciseDone.length > 0 ||
    savedChapters.length > 0 ||
    reviewQueueCount > 0 ||
    quickCheck.mastered > 0 ||
    activityDates.length > 0 ||
    hasGymProgress ||
    hasPlanProgress;

  const resumeTarget = computeResumeTarget({
    hasAnyProgress,
    plan,
    byIndustry,
    reviewQueueCount,
    savedChapters,
  });

  return {
    totalChaptersRead,
    totalChapters,
    simulatorsDone: exerciseDone.length,
    totalSimulators: INDUSTRY_META.length,
    streakDays,
    activeLast7,
    reviewQueueCount,
    hasAnyProgress,
    byIndustry,
    savedChapters,
    gym,
    plan,
    resumeTarget,
  };
}

/**
 * Produces a primitive fingerprint of all 11 localStorage keys for `useSyncExternalStore`.
 * Prefixing `"1|"` guarantees client snapshots differ from the empty SSR snapshot `""`.
 */
export function getStudyStorageFingerprint(source?: StorageSource): string {
  const store: StorageSource | null = source ?? getBrowserStorage();
  if (!store) return "";
  const parts = STUDY_STORAGE_KEY_LIST.map((key) => readRaw(store, key) ?? "");
  return `1|${parts.join("\u001e")}`;
}

/** Builds a clean JSON-serializable backup object of all Path local study keys. */
export function exportAllStudyData(
  source?: StorageSource,
  exportedAt: string = new Date().toISOString(),
): StudyDataBackup {
  const store: StorageSource | null = source ?? getBrowserStorage();
  const keys: Record<string, unknown> = {};

  for (const key of STUDY_STORAGE_KEY_LIST) {
    const raw = readRaw(store, key);
    if (raw === null) {
      keys[key] = null;
      continue;
    }
    const parsed = safeJsonParse(raw);
    keys[key] = parsed;
  }

  return {
    version: 1,
    exportedAt,
    keys,
  };
}

function containsUnsafeKey(value: unknown, depth = 0): boolean {
  if (depth > 20 || value === null || typeof value !== "object") return false;
  if (Array.isArray(value)) {
    return value.some((item) => containsUnsafeKey(item, depth + 1));
  }
  for (const key of Object.getOwnPropertyNames(value)) {
    if (UNSAFE_KEYS.has(key)) return true;
    const nested = (value as Record<string, unknown>)[key];
    if (containsUnsafeKey(nested, depth + 1)) return true;
  }
  return false;
}

function isNonNegFiniteNumber(value: unknown): boolean {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isValidKeyPayload(key: string, value: unknown): boolean {
  if (value === null) return true;

  switch (key) {
    case ALL_STUDY_KEYS.guideRead: {
      if (!isPlainObject(value)) return false;
      for (const [industry, chapters] of Object.entries(value)) {
        if (!isValidIndustrySlug(industry) || !Array.isArray(chapters)) return false;
        if (!chapters.every((item) => typeof item === "string" && VALID_SECTIONS.has(item))) {
          return false;
        }
      }
      return true;
    }

    case ALL_STUDY_KEYS.exerciseDone: {
      return Array.isArray(value) && value.every((item) => isValidIndustrySlug(item));
    }

    case ALL_STUDY_KEYS.flashcards: {
      if (!isPlainObject(value)) return false;
      for (const entry of Object.values(value)) {
        if (!isPlainObject(entry)) return false;
        if (
          entry.box !== undefined &&
          (typeof entry.box !== "number" || !Number.isFinite(entry.box))
        ) {
          return false;
        }
        if (
          entry.dueAt !== undefined &&
          (typeof entry.dueAt !== "number" || !Number.isFinite(entry.dueAt))
        ) {
          return false;
        }
        if (entry.reviews !== undefined && !isNonNegFiniteNumber(entry.reviews)) {
          return false;
        }
        if (entry.mastered !== undefined && typeof entry.mastered !== "boolean") {
          return false;
        }
      }
      return true;
    }

    case ALL_STUDY_KEYS.mathDrill: {
      if (!isPlainObject(value)) return false;
      const numericFields = [
        "bestStreak",
        "bestSprintScore",
        "totalAttempted",
        "totalCorrect",
      ] as const;
      for (const field of numericFields) {
        if (value[field] !== undefined && !isNonNegFiniteNumber(value[field])) {
          return false;
        }
      }
      if (value.byCategory !== undefined) {
        if (!isPlainObject(value.byCategory)) return false;
        for (const [catKey, catVal] of Object.entries(value.byCategory)) {
          if (!VALID_MATH_CATEGORIES.has(catKey) || !isPlainObject(catVal)) return false;
          if (catVal.attempted !== undefined && !isNonNegFiniteNumber(catVal.attempted)) {
            return false;
          }
          if (catVal.correct !== undefined && !isNonNegFiniteNumber(catVal.correct)) {
            return false;
          }
          if (catVal.totalMs !== undefined && !isNonNegFiniteNumber(catVal.totalMs)) {
            return false;
          }
        }
      }
      return true;
    }

    case ALL_STUDY_KEYS.exhibitDrill: {
      if (!isPlainObject(value)) return false;
      if (
        value.masteredIds !== undefined &&
        (!Array.isArray(value.masteredIds) ||
          !value.masteredIds.every((item) => typeof item === "string"))
      ) {
        return false;
      }
      if (value.roundsCompleted !== undefined && !isNonNegFiniteNumber(value.roundsCompleted)) {
        return false;
      }
      return true;
    }

    case ALL_STUDY_KEYS.studyNotes: {
      if (!isPlainObject(value)) return false;
      for (const entry of Object.values(value)) {
        if (!isPlainObject(entry)) return false;
        if (entry.bookmarked !== undefined && typeof entry.bookmarked !== "boolean") return false;
        if (entry.note !== undefined && typeof entry.note !== "string") return false;
        if (entry.title !== undefined && typeof entry.title !== "string") return false;
        if (entry.href !== undefined && typeof entry.href !== "string") return false;
        if (entry.updatedAt !== undefined && typeof entry.updatedAt !== "string") return false;
      }
      return true;
    }

    case ALL_STUDY_KEYS.quickCheck: {
      if (!isPlainObject(value)) return false;
      for (const rating of Object.values(value)) {
        if (rating !== "mastered" && rating !== "review") return false;
      }
      return true;
    }

    case ALL_STUDY_KEYS.studyPlan: {
      if (!isPlainObject(value)) return false;
      if (!isValidIndustrySlug(value.industry)) return false;
      if (!isValidStudyHorizon(value.horizon)) return false;
      if (
        value.interviewDate !== undefined &&
        value.interviewDate !== null &&
        !isValidIsoDate(value.interviewDate)
      ) {
        return false;
      }
      if (
        value.completedTaskIds !== undefined &&
        (!Array.isArray(value.completedTaskIds) ||
          !value.completedTaskIds.every((item) => typeof item === "string"))
      ) {
        return false;
      }
      return true;
    }

    case ALL_STUDY_KEYS.studyActivity: {
      return Array.isArray(value) && value.every((item) => isValidIsoDate(item));
    }

    case ALL_STUDY_KEYS.questionPractice: {
      if (!isPlainObject(value)) return false;
      for (const entry of Object.values(value)) {
        if (!isPlainObject(entry)) return false;
        if (entry.attempts !== undefined && !isNonNegFiniteNumber(entry.attempts)) return false;
        if (
          entry.avgScore !== undefined &&
          (typeof entry.avgScore !== "number" || !Number.isFinite(entry.avgScore))
        ) {
          return false;
        }
        if (entry.scores !== undefined && !isPlainObject(entry.scores)) return false;
      }
      return true;
    }

    case ALL_STUDY_KEYS.practiceHistory: {
      if (!Array.isArray(value)) return false;
      for (const item of value) {
        if (!isPlainObject(item)) return false;
        if (typeof item.id !== "string" || item.id.length === 0) return false;
        if (typeof item.mode !== "string" || item.mode.length === 0) return false;
        if (!isPlainObject(item.scores)) return false;
      }
      return true;
    }

    default:
      return false;
  }
}

function summarizeValidatedBackup(backup: StudyDataBackup): StudyBackupSummary {
  const virtualStore: Record<string, string> = {};
  let populatedKeyCount = 0;

  for (const key of STUDY_STORAGE_KEY_LIST) {
    const value = backup.keys[key];
    if (value !== null && value !== undefined) {
      populatedKeyCount += 1;
      virtualStore[key] = JSON.stringify(value);
    }
  }

  const snapshot = aggregateStudyState(virtualStore);
  return {
    exportedAt: backup.exportedAt,
    chaptersRead: snapshot.totalChaptersRead,
    simulatorsDone: snapshot.simulatorsDone,
    notesCount: snapshot.savedChapters.length,
    planIndustry: snapshot.plan?.industry ?? null,
    populatedKeyCount,
  };
}

/**
 * Validates an already-parsed object against the Path `version: 1` backup schema.
 * Rejects unknown keys, prototype-pollution keys, partial key maps, and malformed per-key payloads.
 */
export function validateStudyBackup(parsed: unknown): StudyBackupValidationResult {
  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      error:
        "El archivo no contiene una copia válida de Path. Selecciona un JSON descargado desde «Mi estudio».",
    };
  }

  if (containsUnsafeKey(parsed)) {
    return {
      ok: false,
      error:
        "El archivo contiene claves no permitidas y se ha rechazado por seguridad. Tus datos actuales siguen intactos.",
    };
  }

  for (const topKey of Object.getOwnPropertyNames(parsed)) {
    if (!ALLOWED_BACKUP_TOP_KEYS.has(topKey)) {
      return {
        ok: false,
        error:
          "El archivo incluye campos desconocidos y no parece una copia de Path. Elige un archivo path-estudio-*.json válido.",
      };
    }
  }

  if (parsed.version !== 1) {
    return {
      ok: false,
      error:
        "Esta versión de copia no es compatible con Path (se esperaba versión 1). Descarga una copia nueva desde tu otro navegador.",
    };
  }

  if (typeof parsed.exportedAt !== "string" || Number.isNaN(Date.parse(parsed.exportedAt))) {
    return {
      ok: false,
      error:
        "La fecha de exportación del archivo no es válida. Selecciona una copia descargada desde «Mi estudio».",
    };
  }

  if (!isPlainObject(parsed.keys)) {
    return {
      ok: false,
      error:
        "La copia está incompleta o dañada (falta el bloque de datos). Selecciona un archivo path-estudio-*.json válido.",
    };
  }

  const rawKeys = parsed.keys;
  const keyNames = Object.getOwnPropertyNames(rawKeys);

  for (const key of keyNames) {
    if (!ALLOWED_STUDY_KEY_SET.has(key)) {
      return {
        ok: false,
        error:
          "El archivo contiene claves desconocidas que no pertenecen a Path. Tus datos actuales no se han modificado.",
      };
    }
  }

  if (keyNames.length !== STUDY_STORAGE_KEY_LIST.length) {
    return {
      ok: false,
      error:
        "La copia está incompleta (faltan claves de estudio). Selecciona un archivo path-estudio-*.json completo.",
    };
  }

  const cleanKeys: Record<string, unknown> = {};
  for (const key of STUDY_STORAGE_KEY_LIST) {
    if (!Object.prototype.hasOwnProperty.call(rawKeys, key)) {
      return {
        ok: false,
        error:
          "La copia está incompleta (faltan claves de estudio). Selecciona un archivo path-estudio-*.json completo.",
      };
    }
    const value = rawKeys[key];
    if (!isValidKeyPayload(key, value)) {
      return {
        ok: false,
        error:
          "Algunos datos de la copia tienen un formato no válido y no se han aplicado. Elige una copia sin modificar.",
      };
    }
    cleanKeys[key] = value;
  }

  const backup: StudyDataBackup = {
    version: 1,
    exportedAt: parsed.exportedAt,
    keys: cleanKeys,
  };

  return {
    ok: true,
    backup,
    summary: summarizeValidatedBackup(backup),
  };
}

/** Parses raw JSON text and validates it as a Path `version: 1` study backup without touching storage. */
export function parseStudyBackup(rawText: string): StudyBackupValidationResult {
  if (typeof rawText !== "string" || rawText.trim().length === 0) {
    return {
      ok: false,
      error: "El archivo está vacío. Selecciona una copia local de Path en formato JSON (.json).",
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error:
        "No se pudo leer el archivo porque no es un JSON válido. Selecciona tu archivo path-estudio-*.json.",
    };
  }

  return validateStudyBackup(parsed);
}

/**
 * Validates and atomically restores all 11 Path study keys to `localStorage` (removing keys set to `null`).
 * Rolls back to previous values if storage throws (e.g. quota exceeded) and broadcasts all `STUDY_WATCHED_EVENTS`.
 */
export function importAllStudyData(
  backupOrRaw: StudyDataBackup | string,
  storage?: StorageLike,
): ImportStudyDataResult {
  const validated =
    typeof backupOrRaw === "string"
      ? parseStudyBackup(backupOrRaw)
      : validateStudyBackup(backupOrRaw);

  if (!validated.ok) {
    return validated;
  }

  const store = storage ?? getBrowserStorage();
  if (!store) {
    return {
      ok: false,
      error:
        "No se puede acceder al almacenamiento local en este navegador (modo privado o bloqueado).",
    };
  }

  const previous = new Map<string, string | null>();
  for (const key of STUDY_STORAGE_KEY_LIST) {
    try {
      previous.set(key, store.getItem(key));
    } catch {
      previous.set(key, null);
    }
  }

  try {
    for (const key of STUDY_STORAGE_KEY_LIST) {
      const value = validated.backup.keys[key];
      if (value === null) {
        store.removeItem(key);
      } else {
        store.setItem(key, JSON.stringify(value));
      }
    }
  } catch {
    for (const key of STUDY_STORAGE_KEY_LIST) {
      const prev = previous.get(key) ?? null;
      try {
        if (prev === null) {
          store.removeItem(key);
        } else {
          store.setItem(key, prev);
        }
      } catch {
        // Best-effort rollback if storage remains unavailable.
      }
    }
    return {
      ok: false,
      error:
        "No se pudo guardar la copia en este navegador (espacio lleno o modo privado). Tus datos anteriores siguen intactos.",
    };
  }

  if (!storage && typeof window !== "undefined") {
    for (const eventName of STUDY_WATCHED_EVENTS) {
      try {
        window.dispatchEvent(new CustomEvent(eventName));
      } catch {
        // Ignore environments without CustomEvent support.
      }
    }
  }

  return {
    ok: true,
    summary: validated.summary,
  };
}

function formatIsoDay(iso: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

/** Renders saved chapters and personal notes as a clean Spanish Markdown document. */
export function exportStudyNotesMarkdown(
  source?: StorageSource,
  generatedAt: string = new Date().toISOString(),
): string {
  const snapshot = aggregateStudyState(source);
  const dateLabel = formatIsoDay(generatedAt) || toLocalIsoDate();
  const lines: string[] = [
    "# Mis apuntes de estudio en Path",
    "",
    `Exportado el ${dateLabel}. Avance local: ${snapshot.totalChaptersRead} de ${snapshot.totalChapters} capítulos leídos y ${snapshot.simulatorsDone} de ${snapshot.totalSimulators} simuladores completados.`,
    "",
  ];

  if (snapshot.savedChapters.length === 0) {
    lines.push("Todavía no tienes capítulos guardados ni apuntes personales en este navegador.");
    lines.push("");
    return lines.join("\n");
  }

  for (const entry of snapshot.savedChapters) {
    lines.push(`## ${entry.title}`);
    lines.push("");
    lines.push(`- Ruta: ${entry.href}`);
    lines.push(`- Estado: ${entry.bookmarked ? "Guardado" : "Con apuntes"}`);
    const updatedDay = formatIsoDay(entry.updatedAt);
    if (updatedDay) {
      lines.push(`- Actualizado: ${updatedDay}`);
    }
    if (entry.note) {
      lines.push("");
      lines.push(entry.note);
    }
    lines.push("");
  }

  return lines.join("\n");
}

/** Removes all 11 Path local study keys and broadcasts sync events so all islands refresh. */
export function resetAllStudyData(storage?: StorageLike): void {
  const store = storage ?? getBrowserStorage();
  if (store) {
    for (const key of STUDY_STORAGE_KEY_LIST) {
      try {
        store.removeItem(key);
      } catch {
        // Private browsing or storage error: continue clearing the rest.
      }
    }
  }

  if (!storage && typeof window !== "undefined") {
    for (const eventName of STUDY_WATCHED_EVENTS) {
      try {
        window.dispatchEvent(new CustomEvent(eventName));
      } catch {
        // Ignore environments without CustomEvent support.
      }
    }
  }
}
