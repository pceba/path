/**
 * Pure aggregator across all 11 browser-local Path study stores.
 *
 * Self-contained by design: defines strict, zero-dependency parsers directly here so the
 * study cockpit and returning-learner badges never crash on corrupted JSON, missing keys,
 * or private browsing restrictions.
 */

import {
  getIndustry,
  INDUSTRIES,
  pageHref,
  SECTION_SLUGS,
  type IndustrySlug,
} from "../../../content/catalog";
import {
  activeDaysLast7,
  computeStudyStreak,
  generateStudyPlan,
  isValidIndustrySlug,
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

export type StorageSource = StorageLike | Record<string, string | null | undefined>;

export type IndustryStudyProgress = {
  slug: IndustrySlug;
  title: string;
  short: string;
  readCount: number;
  totalCount: number;
  simulatorDone: boolean;
  readinessPct: number;
  nextChapterHref: string | null;
  nextChapterTitle: string | null;
  exerciseHref: string;
};

export type SavedChapterEntry = {
  key: string;
  bookmarked: boolean;
  note: string;
  title: string;
  href: string;
  updatedAt: string;
};

export type GymStats = {
  mathBestStreak: number;
  mathBestSprint: number;
  mathTotalAttempted: number;
  mathTotalCorrect: number;
  exhibitMastered: number;
  exhibitRounds: number;
  flashcardsMastered: number;
  flashcardsReviewed: number;
  questionsPracticed: number;
  aiPracticeSessions: number;
};

export type ResumeTarget = {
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

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const VALID_SECTIONS = new Set<string>(SECTION_SLUGS);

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

type ParsedMathDrill = {
  bestStreak: number;
  bestSprintScore: number;
  totalAttempted: number;
  totalCorrect: number;
};

function parseMathDrill(raw: string | null): ParsedMathDrill {
  const parsed = safeJsonParse(raw);
  if (!isPlainObject(parsed)) {
    return { bestStreak: 0, bestSprintScore: 0, totalAttempted: 0, totalCorrect: 0 };
  }
  const totalAttempted = toNonNegInt(parsed.totalAttempted);
  const totalCorrect = Math.min(toNonNegInt(parsed.totalCorrect), totalAttempted || Infinity);
  return {
    bestStreak: toNonNegInt(parsed.bestStreak),
    bestSprintScore: toNonNegInt(parsed.bestSprintScore),
    totalAttempted,
    totalCorrect: Number.isFinite(totalCorrect) ? totalCorrect : 0,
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
        const industryTitle = getIndustry(plan.industry)?.title ?? plan.industry;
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

  const byIndustry: IndustryStudyProgress[] = INDUSTRIES.map((industry) => {
    const readSlugs = guideRead[industry.slug] ?? [];
    const readSet = new Set(readSlugs);
    const totalCount = industry.sections.length;
    const readCount = industry.sections.filter((section) => readSet.has(section.slug)).length;
    const simulatorDone = doneSet.has(industry.slug);
    const nextSection = industry.sections.find((section) => !readSet.has(section.slug));

    totalChaptersRead += readCount;
    totalChapters += totalCount;

    return {
      slug: industry.slug,
      title: industry.title,
      short: industry.short ?? industry.title,
      readCount,
      totalCount,
      simulatorDone,
      readinessPct: computeReadinessPct(readCount, totalCount, simulatorDone),
      nextChapterHref: nextSection ? pageHref(industry.slug, nextSection.slug) : null,
      nextChapterTitle: nextSection ? nextSection.title : null,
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
    totalSimulators: INDUSTRIES.length,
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
