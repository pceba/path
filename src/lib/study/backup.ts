/**
 * Click-only local study backup, restore, reset, and Markdown export helpers.
 *
 * Split from `./aggregate` so `/estudio` and returning-learner banners do not ship
 * backup validation and serialization code in their initial client bundles.
 */

import type { IndustrySlug } from "../../../content/catalog-meta";
import {
  aggregateStudyState,
  ALL_STUDY_KEYS,
  getBrowserStorage,
  isPlainObject,
  readRaw,
  safeJsonParse,
  STUDY_STORAGE_KEY_LIST,
  UNSAFE_KEYS,
  VALID_SECTIONS,
  type StorageSource,
} from "./aggregate";
import {
  isValidIndustrySlug,
  isValidIsoDate,
  isValidStudyHorizon,
  STUDY_WATCHED_EVENTS,
  toLocalIsoDate,
  type StorageLike,
} from "./planner";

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

const ALLOWED_BACKUP_TOP_KEYS = new Set(["version", "exportedAt", "keys"]);
const ALLOWED_STUDY_KEY_SET = new Set<string>(STUDY_STORAGE_KEY_LIST);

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
        const validCategories = new Set(["margenes", "crecimiento", "breakeven", "estimacion"]);
        for (const [catKey, catVal] of Object.entries(value.byCategory)) {
          if (!validCategories.has(catKey) || !isPlainObject(catVal)) return false;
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
        if (entry.outline !== undefined && typeof entry.outline !== "string") return false;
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
    if (!Object.hasOwn(rawKeys, key)) {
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

  if (snapshot.savedChapters.length === 0 && snapshot.rehearsalOutlines.length === 0) {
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

  if (snapshot.rehearsalOutlines.length > 0) {
    lines.push("## Esquemas de ensayo");
    lines.push("");
    for (const item of snapshot.rehearsalOutlines) {
      lines.push(`### ${item.questionId}`);
      lines.push("");
      if (item.avgScore !== null) {
        const formattedScore = (Math.round(item.avgScore * 10) / 10).toFixed(1).replace(".", ",");
        lines.push(`- Autoevaluación: ${formattedScore}/5`);
      }
      const practicedDay = formatIsoDay(item.practicedAt);
      if (practicedDay) {
        lines.push(`- Actualizado: ${practicedDay}`);
      }
      if (item.avgScore !== null || practicedDay) {
        lines.push("");
      }
      lines.push(item.outline);
      lines.push("");
    }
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
