"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Feedback } from "./feedback";
import {
  addEntry,
  HISTORY_KEY,
  makeEntry,
  parseHistory,
  removeEntry,
  serializeHistory,
  type HistoryEntry,
} from "./history";
import type { ModeId } from "./modes";

/**
 * React view of `path.practice.history.v1`. Same pattern as the key store: storage is an
 * external store, the server render and first client render see "empty", then the real list.
 * Every storage access is inside try/catch (private mode, blocked storage).
 */
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function read(): string {
  try {
    return localStorage.getItem(HISTORY_KEY) ?? "";
  } catch {
    return "";
  }
}

function write(list: HistoryEntry[]): boolean {
  try {
    if (list.length === 0) localStorage.removeItem(HISTORY_KEY);
    else localStorage.setItem(HISTORY_KEY, serializeHistory(list));
    emit();
    return true;
  } catch {
    return false;
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function useHistory(): HistoryEntry[] {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  return useMemo(() => parseHistory(raw), [raw]);
}

/**
 * Stores the score of a finished session. Returns `null` when the feedback rated nothing (nothing
 * to keep), otherwise whether the browser accepted it.
 */
export function recordSession(
  mode: ModeId,
  feedback: Feedback,
  seconds: number | null,
  turns: number,
): boolean | null {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const entry = makeEntry(mode, feedback, { id, now: new Date(), seconds, turns });
  return entry ? saveSession(entry) : null;
}

/** Returns false when the browser would not store it. */
export function saveSession(entry: HistoryEntry): boolean {
  return write(addEntry(parseHistory(read()), entry));
}

export function deleteSession(id: string): boolean {
  return write(removeEntry(parseHistory(read()), id));
}

export function clearHistory(): boolean {
  return write([]);
}
