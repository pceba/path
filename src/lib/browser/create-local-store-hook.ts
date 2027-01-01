"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

export interface LocalStoreConfig<T> {
  storageKey: string;
  event: string;
  parseStored: (raw: string | null) => T[];
  serialize: (items: T[]) => string;
  saveLocal: (items: T[]) => boolean;
  clearLocal: () => void;
}

export interface LocalStoreHookResult<T> {
  items: T[] | null;
  save: (next: T[]) => boolean;
  clear: () => void;
  persisted: boolean;
}

const getServerSnapshot = () => null;

/**
 * Creates a client hook backed by `localStorage` with in-memory fallback when storage is blocked.
 * `items` is `null` during SSR so server and first client frame render the same, and `persisted`
 * is `false` when the last write fell back to memory.
 */
export function createLocalStoreHook<T>(
  config: LocalStoreConfig<T>,
): () => LocalStoreHookResult<T> {
  const { storageKey, event, parseStored, serialize, saveLocal, clearLocal } = config;
  /** Copy kept in memory when the browser refuses to store, so the page still works until reload. */
  let memory: string | null = null;
  let failed = false;

  function subscribe(onChange: () => void) {
    window.addEventListener("storage", onChange);
    window.addEventListener(event, onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener(event, onChange);
    };
  }

  function snapshot(): string {
    if (memory !== null) return memory;
    try {
      return window.localStorage.getItem(storageKey) ?? "";
    } catch {
      return "";
    }
  }

  function dispatchChange(): void {
    if (
      typeof window !== "undefined" &&
      typeof window.dispatchEvent === "function" &&
      typeof Event === "function"
    ) {
      window.dispatchEvent(new Event(event));
    }
  }

  function runAndObserveDispatch(fn: () => void): boolean {
    if (typeof window === "undefined" || typeof window.addEventListener !== "function") {
      fn();
      return false;
    }
    let dispatched = false;
    const onEvent = () => {
      dispatched = true;
    };
    window.addEventListener(event, onEvent);
    try {
      fn();
    } finally {
      window.removeEventListener(event, onEvent);
    }
    return dispatched;
  }

  return function useLocalStore(): LocalStoreHookResult<T> {
    const raw = useSyncExternalStore(subscribe, snapshot, getServerSnapshot);
    const items = useMemo<T[] | null>(() => (raw === null ? null : parseStored(raw)), [raw]);

    const save = useCallback((next: T[]): boolean => {
      memory = null;
      failed = false;
      let ok = false;
      const dispatched = runAndObserveDispatch(() => {
        ok = saveLocal(next);
      });
      if (!ok) {
        failed = true;
        memory = serialize(next);
      }
      if (!dispatched) {
        dispatchChange();
      }
      return ok;
    }, []);

    const clear = useCallback(() => {
      memory = null;
      failed = false;
      const dispatched = runAndObserveDispatch(() => {
        clearLocal();
      });
      if (!dispatched) {
        dispatchChange();
      }
    }, []);

    return { items, save, clear, persisted: !failed };
  };
}
