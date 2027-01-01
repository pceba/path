"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  clearLocalFollowed,
  FOLLOWED_STORAGE_KEY,
  parseStoredFollowed,
  saveLocalFollowed,
  serializeFollowed,
} from "@/lib/saved/companies-store";
import type { FollowedCompany } from "@/lib/saved/companies-types";

const EVENT = "path:followed";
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
    return window.localStorage.getItem(FOLLOWED_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/**
 * Followed employers of a visitor without an account (`path.followed.v1`). `items` is `null`
 * until the browser has hydrated so the server and first client frame match.
 */
export function useLocalFollowed() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const items = useMemo<FollowedCompany[] | null>(
    () => (raw === null ? null : parseStoredFollowed(raw)),
    [raw],
  );

  const save = useCallback((next: FollowedCompany[]): boolean => {
    const ok = saveLocalFollowed(next);
    failed = !ok;
    memory = ok ? null : serializeFollowed(next);
    window.dispatchEvent(new Event(EVENT));
    return ok;
  }, []);

  const clear = useCallback(() => {
    clearLocalFollowed();
    memory = null;
    failed = false;
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { items, save, clear, persisted: !failed };
}
