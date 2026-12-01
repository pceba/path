"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { clearLocal, parseStored, saveLocal, serialize, STORAGE_KEY } from "@/lib/saved/store";
import type { SavedItem } from "@/lib/saved/types";

const EVENT = "path:saved";
/** Copy kept in memory when the browser refuses to store, so the page still works until reload. */
let memory: string | null = null;
let failed = false;

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function snapshot(): string {
  if (memory !== null) return memory;
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/**
 * The saves of a visitor without an account. `items` is `null` until the browser has hydrated
 * (so the server and the first client frame render the same) and `persisted` is false when the
 * browser refused to store.
 */
export function useLocalSaved() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const items = useMemo<SavedItem[] | null>(() => (raw === null ? null : parseStored(raw)), [raw]);

  const save = useCallback((next: SavedItem[]): boolean => {
    const ok = saveLocal(next);
    failed = !ok;
    memory = ok ? null : serialize(next);
    window.dispatchEvent(new Event(EVENT));
    return ok;
  }, []);

  const clear = useCallback(() => {
    clearLocal();
    memory = null;
    failed = false;
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { items, save, clear, persisted: !failed };
}
