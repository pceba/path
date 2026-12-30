/**
 * Local-only study state for industry chapters and preparation guides.
 *
 * Stored exclusively in `localStorage` under three versioned keys:
 * - `path:study-prefs.v1`   — reading font size (`normal` | `large`) and focus mode
 * - `path:study-notes.v1`   — per-chapter bookmarks and personal study notes
 * - `path:quick-check.v1`   — active-recall concept check ratings (`mastered` | `review`)
 *
 * Zero network calls, SSR-safe, resilient to private browsing / storage errors and corrupted JSON,
 * and broadcasts CustomEvents + listens to cross-tab `storage` events so sibling client islands
 * stay in sync via `useSyncExternalStore`.
 */

export const STUDY_PREFS_KEY = "path:study-prefs.v1";
export const STUDY_NOTES_KEY = "path:study-notes.v1";
export const QUICK_CHECK_KEY = "path:quick-check.v1";

const STUDY_PREFS_EVENT = "path:study-prefs-change";
const STUDY_NOTES_EVENT = "path:study-notes-change";
const QUICK_CHECK_EVENT = "path:quick-check-change";

type StudyFontSize = "normal" | "large";

type StudyPrefs = {
  fontSize: StudyFontSize;
  focusMode: boolean;
};

type StudyNoteEntry = {
  bookmarked: boolean;
  note: string;
  title: string;
  href: string;
  updatedAt: string;
};

type StudyNotesMap = Record<string, StudyNoteEntry>;

type QuickCheckStatus = "mastered" | "review";

type QuickCheckMap = Record<string, QuickCheckStatus>;

type StudyNoteMeta = {
  title: string;
  href: string;
};

export const DEFAULT_STUDY_PREFS: StudyPrefs = {
  fontSize: "normal",
  focusMode: false,
};

const SERVER_STUDY_PREFS_SNAPSHOT = "normal|0";

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const SNAPSHOT_SEP = "\u001f";
const MAX_NOTE_LENGTH = 20_000;

function isSafeKey(key: string): boolean {
  return key.length > 0 && !UNSAFE_KEYS.has(key);
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function notifyChange(eventName: string, detail?: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(eventName, detail ? { detail } : undefined));
  } catch {
    // Ignore environments without CustomEvent support.
  }
}

/* ------------------------------------------------------------------ study prefs */

/** Parses raw JSON into a sanitized `StudyPrefs` object. */
export function parseStudyPrefs(raw: string | null | undefined): StudyPrefs {
  if (!raw) return { ...DEFAULT_STUDY_PREFS };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ...DEFAULT_STUDY_PREFS };
    }
    const obj = parsed as Record<string, unknown>;
    return {
      fontSize: obj.fontSize === "large" ? "large" : "normal",
      focusMode: obj.focusMode === true,
    };
  } catch {
    return { ...DEFAULT_STUDY_PREFS };
  }
}

/** Reads local reading preferences; returns defaults on SSR or storage errors. */
export function readStudyPrefs(): StudyPrefs {
  const storage = getStorage();
  if (!storage) return { ...DEFAULT_STUDY_PREFS };
  try {
    return parseStudyPrefs(storage.getItem(STUDY_PREFS_KEY));
  } catch {
    return { ...DEFAULT_STUDY_PREFS };
  }
}

/** Persists reading preferences and notifies listeners. */
export function writeStudyPrefs(prefs: StudyPrefs): StudyPrefs {
  const sanitized: StudyPrefs = {
    fontSize: prefs.fontSize === "large" ? "large" : "normal",
    focusMode: Boolean(prefs.focusMode),
  };
  const storage = getStorage();
  if (storage) {
    try {
      if (sanitized.fontSize === "normal" && !sanitized.focusMode) {
        storage.removeItem(STUDY_PREFS_KEY);
      } else {
        storage.setItem(STUDY_PREFS_KEY, JSON.stringify(sanitized));
      }
    } catch {
      // Private browsing or quota exceeded: degrade silently.
    }
  }
  notifyChange(STUDY_PREFS_EVENT, { prefs: sanitized });
  return sanitized;
}

export function toggleStudyFontSize(): StudyPrefs {
  const current = readStudyPrefs();
  return writeStudyPrefs({
    ...current,
    fontSize: current.fontSize === "large" ? "normal" : "large",
  });
}

export function setStudyFocusMode(focusMode: boolean): StudyPrefs {
  const current = readStudyPrefs();
  if (current.focusMode === focusMode) return current;
  return writeStudyPrefs({ ...current, focusMode });
}

export function toggleStudyFocusMode(): StudyPrefs {
  const current = readStudyPrefs();
  return writeStudyPrefs({ ...current, focusMode: !current.focusMode });
}

/** Primitive snapshot for `useSyncExternalStore` (`"normal|0"`, `"large|1"`, etc.). */
export function getStudyPrefsSnapshot(): string {
  const prefs = readStudyPrefs();
  return `${prefs.fontSize}|${prefs.focusMode ? "1" : "0"}`;
}

/** SSR snapshot for `useSyncExternalStore`. */
export function getServerStudyPrefsSnapshot(): string {
  return SERVER_STUDY_PREFS_SNAPSHOT;
}

/** Decodes a snapshot returned by `getStudyPrefsSnapshot`. */
export function parseStudyPrefsSnapshot(snapshot: string): StudyPrefs {
  const [size, focus] = snapshot.split("|");
  return {
    fontSize: size === "large" ? "large" : "normal",
    focusMode: focus === "1",
  };
}

/** Subscribes to reading preference updates in this tab and across tabs. */
export function subscribeStudyPrefs(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onCustom = () => listener();
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STUDY_PREFS_KEY) {
      listener();
    }
  };
  window.addEventListener(STUDY_PREFS_EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(STUDY_PREFS_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}

/* ------------------------------------------------------------------ study notes & bookmarks */

/** Parses raw JSON into a sanitized map of per-chapter bookmarks and personal notes. */
export function parseStudyNotes(raw: string | null | undefined): StudyNotesMap {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: StudyNotesMap = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!isSafeKey(key) || !value || typeof value !== "object" || Array.isArray(value)) {
        continue;
      }
      const obj = value as Record<string, unknown>;
      const bookmarked = obj.bookmarked === true;
      const note = typeof obj.note === "string" ? obj.note.slice(0, MAX_NOTE_LENGTH) : "";
      if (!bookmarked && note.trim().length === 0) continue;
      const title = typeof obj.title === "string" ? obj.title.trim() : "";
      const href = typeof obj.href === "string" ? obj.href.trim() : "";
      const updatedAt = typeof obj.updatedAt === "string" ? obj.updatedAt : "";
      out[key] = { bookmarked, note, title, href, updatedAt };
    }
    return out;
  } catch {
    return {};
  }
}

type StudyNotesCache = {
  raw: string | null;
  map: StudyNotesMap;
  bookmarkedSnapshots: Map<string, string>;
  noteSnapshots: Map<string, string>;
};

let studyNotesCache: StudyNotesCache | null = null;

function getCachedStudyNotes(): StudyNotesCache | null {
  const storage = getStorage();
  if (!storage) return null;
  let raw: string | null;
  try {
    raw = storage.getItem(STUDY_NOTES_KEY);
  } catch {
    return null;
  }
  if (studyNotesCache && studyNotesCache.raw === raw) {
    return studyNotesCache;
  }
  studyNotesCache = {
    raw,
    map: parseStudyNotes(raw),
    bookmarkedSnapshots: new Map<string, string>(),
    noteSnapshots: new Map<string, string>(),
  };
  return studyNotesCache;
}

function writeAllStudyNotes(map: StudyNotesMap, changedKey?: string): void {
  const storage = getStorage();
  if (storage) {
    try {
      if (Object.keys(map).length === 0) {
        storage.removeItem(STUDY_NOTES_KEY);
        studyNotesCache = {
          raw: null,
          map: {},
          bookmarkedSnapshots: new Map(),
          noteSnapshots: new Map(),
        };
      } else {
        const raw = JSON.stringify(map);
        storage.setItem(STUDY_NOTES_KEY, raw);
        studyNotesCache = {
          raw,
          map: { ...map },
          bookmarkedSnapshots: new Map(),
          noteSnapshots: new Map(),
        };
      }
    } catch {
      // Private browsing or quota exceeded: degrade silently.
    }
  }
  notifyChange(STUDY_NOTES_EVENT, changedKey ? { noteKey: changedKey } : undefined);
}

/** Reads the full map of bookmarks and notes. Returns `{}` on SSR or storage errors. */
export function readAllStudyNotes(): StudyNotesMap {
  const cached = getCachedStudyNotes();
  return cached ? { ...cached.map } : {};
}

/** Returns the stored note/bookmark entry for `noteKey`, or `null` when absent. */
export function getStudyNote(noteKey: string): StudyNoteEntry | null {
  if (!isSafeKey(noteKey)) return null;
  const entry = getCachedStudyNotes()?.map[noteKey];
  return entry ? { ...entry } : null;
}

/** Toggles the bookmark flag for `noteKey`. Removes the entry if unbookmarked and note is empty. */
export function toggleBookmark(noteKey: string, meta: StudyNoteMeta): StudyNoteEntry | null {
  if (!isSafeKey(noteKey)) return null;
  const map = readAllStudyNotes();
  const current = map[noteKey];
  const nextBookmarked = !(current?.bookmarked === true);
  const existingNote = current?.note ?? "";

  if (!nextBookmarked && existingNote.trim().length === 0) {
    delete map[noteKey];
    writeAllStudyNotes(map, noteKey);
    return null;
  }

  const entry: StudyNoteEntry = {
    bookmarked: nextBookmarked,
    note: existingNote,
    title: meta.title.trim() || current?.title || noteKey,
    href: meta.href.trim() || current?.href || "",
    updatedAt: new Date().toISOString(),
  };
  map[noteKey] = entry;
  writeAllStudyNotes(map, noteKey);
  return { ...entry };
}

/** Saves personal note text for `noteKey`, preserving any existing bookmark state. */
export function saveStudyNote(
  noteKey: string,
  note: string,
  meta: StudyNoteMeta,
): StudyNoteEntry | null {
  if (!isSafeKey(noteKey)) return null;
  const map = readAllStudyNotes();
  const current = map[noteKey];
  const cleanNote = note.slice(0, MAX_NOTE_LENGTH);
  const bookmarked = current?.bookmarked === true;

  if (!bookmarked && cleanNote.trim().length === 0) {
    if (noteKey in map) {
      delete map[noteKey];
      writeAllStudyNotes(map, noteKey);
    }
    return null;
  }

  const entry: StudyNoteEntry = {
    bookmarked,
    note: cleanNote,
    title: meta.title.trim() || current?.title || noteKey,
    href: meta.href.trim() || current?.href || "",
    updatedAt: new Date().toISOString(),
  };
  map[noteKey] = entry;
  writeAllStudyNotes(map, noteKey);
  return { ...entry };
}

/** Clears the personal note text for `noteKey` while keeping any active bookmark. */
export function clearStudyNote(noteKey: string): StudyNoteEntry | null {
  if (!isSafeKey(noteKey)) return null;
  const map = readAllStudyNotes();
  const current = map[noteKey];
  if (!current) return null;

  if (!current.bookmarked) {
    delete map[noteKey];
    writeAllStudyNotes(map, noteKey);
    return null;
  }

  const entry: StudyNoteEntry = {
    ...current,
    note: "",
    updatedAt: new Date().toISOString(),
  };
  map[noteKey] = entry;
  writeAllStudyNotes(map, noteKey);
  return { ...entry };
}

/** Primitive snapshot for a single chapter's note/bookmark entry for `useSyncExternalStore`. */
export function getStudyNoteSnapshot(noteKey: string): string {
  if (!isSafeKey(noteKey)) return "";
  const cached = getCachedStudyNotes();
  if (!cached) return "";
  const existing = cached.noteSnapshots.get(noteKey);
  if (existing !== undefined) return existing;
  const entry = cached.map[noteKey];
  const snapshot = entry ? JSON.stringify(entry) : "";
  cached.noteSnapshots.set(noteKey, snapshot);
  return snapshot;
}

/** SSR snapshot for `getStudyNoteSnapshot`. */
export function getServerStudyNoteSnapshot(): string {
  return "";
}

/** Parses a snapshot produced by `getStudyNoteSnapshot`. */
export function parseStudyNoteSnapshot(snapshot: string): StudyNoteEntry | null {
  if (!snapshot) return null;
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const obj = parsed as Record<string, unknown>;
    return {
      bookmarked: obj.bookmarked === true,
      note: typeof obj.note === "string" ? obj.note : "",
      title: typeof obj.title === "string" ? obj.title : "",
      href: typeof obj.href === "string" ? obj.href : "",
      updatedAt: typeof obj.updatedAt === "string" ? obj.updatedAt : "",
    };
  } catch {
    return null;
  }
}

/**
 * Primitive snapshot of bookmarked keys (optionally filtered by prefix such as `"consultoria/"`).
 * Suitable for `useSyncExternalStore` without allocating unstable arrays between renders.
 */
export function getBookmarkedKeysSnapshot(prefix?: string): string {
  const cached = getCachedStudyNotes();
  if (!cached) return "";
  const cacheKey = prefix ?? "";
  const existing = cached.bookmarkedSnapshots.get(cacheKey);
  if (existing !== undefined) return existing;
  const keys: string[] = [];
  for (const [key, entry] of Object.entries(cached.map)) {
    if (!entry.bookmarked) continue;
    if (prefix && !key.startsWith(prefix)) continue;
    keys.push(prefix ? key.slice(prefix.length) : key);
  }
  keys.sort();
  const snapshot = keys.join(SNAPSHOT_SEP);
  cached.bookmarkedSnapshots.set(cacheKey, snapshot);
  return snapshot;
}

/** Splits a key snapshot produced by `getBookmarkedKeysSnapshot`. */
export function splitSnapshotKeys(snapshot: string): string[] {
  return snapshot ? snapshot.split(SNAPSHOT_SEP) : [];
}

/** Subscribes to study notes / bookmark changes in this tab and across tabs. */
export function subscribeStudyNotes(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onCustom = () => listener();
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STUDY_NOTES_KEY) {
      listener();
    }
  };
  window.addEventListener(STUDY_NOTES_EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(STUDY_NOTES_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}

/** Formats all bookmarks and personal notes as clean Spanish Markdown for local download. */
export function exportStudyNotesMarkdown(notesMap: StudyNotesMap): string {
  const entries = Object.entries(notesMap)
    .filter(([, entry]) => entry.bookmarked || entry.note.trim().length > 0)
    .sort(([keyA, a], [keyB, b]) => {
      if (a.updatedAt !== b.updatedAt) return b.updatedAt.localeCompare(a.updatedAt);
      return keyA.localeCompare(keyB);
    });

  if (entries.length === 0) {
    return [
      "# Notas y capítulos guardados en Path",
      "",
      "Todavía no tienes capítulos guardados ni notas personales en este navegador.",
      "",
    ].join("\n");
  }

  const lines: string[] = [
    "# Notas y capítulos guardados en Path",
    "",
    "Exportado desde tu navegador (almacenamiento local, sin subir datos a ningún servidor).",
    "",
  ];

  for (const [key, entry] of entries) {
    const heading = entry.title.trim() || key;
    const statusParts: string[] = [];
    if (entry.bookmarked) statusParts.push("Guardado");
    if (entry.note.trim().length > 0) statusParts.push("Con nota");

    lines.push(`## ${heading}`);
    lines.push("");
    lines.push(`- Estado: ${statusParts.join(", ")}`);
    if (entry.href) lines.push(`- Ruta: ${entry.href}`);
    if (entry.updatedAt) {
      const dateOnly = entry.updatedAt.slice(0, 10);
      lines.push(`- Actualizado: ${dateOnly}`);
    }
    if (entry.note.trim().length > 0) {
      lines.push("");
      lines.push(entry.note.trim());
    }
    lines.push("");
  }

  return lines.join("\n");
}

/* ------------------------------------------------------------------ quick checks */

/** Parses raw JSON into a sanitized map of quick-check item IDs to `"mastered" | "review"`. */
export function parseQuickChecks(raw: string | null | undefined): QuickCheckMap {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: QuickCheckMap = {};
    for (const [id, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!isSafeKey(id)) continue;
      if (value === "mastered" || value === "review") {
        out[id] = value;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function writeAllQuickChecks(map: QuickCheckMap, itemId?: string): void {
  const storage = getStorage();
  if (storage) {
    try {
      if (Object.keys(map).length === 0) {
        storage.removeItem(QUICK_CHECK_KEY);
      } else {
        storage.setItem(QUICK_CHECK_KEY, JSON.stringify(map));
      }
    } catch {
      // Private browsing or quota exceeded: degrade silently.
    }
  }
  notifyChange(QUICK_CHECK_EVENT, itemId ? { itemId } : undefined);
}

/** Reads the full quick-check ratings map. Returns `{}` on SSR or storage errors. */
export function readAllQuickChecks(): QuickCheckMap {
  const storage = getStorage();
  if (!storage) return {};
  try {
    return parseQuickChecks(storage.getItem(QUICK_CHECK_KEY));
  } catch {
    return {};
  }
}

/** Returns `"mastered"`, `"review"`, or `null` for `itemId`. */
export function getQuickCheckStatus(itemId: string): QuickCheckStatus | null {
  if (!isSafeKey(itemId)) return null;
  return readAllQuickChecks()[itemId] ?? null;
}

/** Toggles a quick-check rating: clicking the active rating clears it; otherwise sets it. */
export function toggleQuickCheckStatus(
  itemId: string,
  status: QuickCheckStatus,
): QuickCheckStatus | null {
  if (!isSafeKey(itemId)) return null;
  const map = readAllQuickChecks();
  if (map[itemId] === status) {
    delete map[itemId];
    writeAllQuickChecks(map, itemId);
    return null;
  }
  map[itemId] = status;
  writeAllQuickChecks(map, itemId);
  return status;
}

/** Primitive snapshot (`""`, `"mastered"`, or `"review"`) for `useSyncExternalStore`. */
export function getQuickCheckSnapshot(itemId: string): "" | QuickCheckStatus {
  return getQuickCheckStatus(itemId) ?? "";
}

/** SSR snapshot for `getQuickCheckSnapshot`. */
export function getServerQuickCheckSnapshot(): "" {
  return "";
}

/** Subscribes to quick-check updates in this tab and across tabs. */
export function subscribeQuickChecks(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onCustom = () => listener();
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === QUICK_CHECK_KEY) {
      listener();
    }
  };
  window.addEventListener(QUICK_CHECK_EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(QUICK_CHECK_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}
