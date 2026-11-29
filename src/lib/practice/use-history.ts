"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  addEntry,
  HISTORY_KEY,
  parseHistory,
  removeEntry,
  serializeHistory,
  type HistoryEntry,
} from "./history";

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
