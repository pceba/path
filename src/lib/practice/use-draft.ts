"use client";

import { useMemo, useSyncExternalStore } from "react";
import { clearDraft, DRAFT_KEY, parseDraft, saveDraft, type SessionDraft } from "./draft";

/**
 * React view of the tab-scoped practice draft in `sessionStorage`. Mirrors `use-history.ts` and
 * `use-key.ts`: `useSyncExternalStore` keeps the server render and initial hydration equal
 * (empty), then switches to the stored draft if present.
 */
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function readRaw(): string {
  try {
    return sessionStorage.getItem(DRAFT_KEY) ?? "";
  } catch {
    return "";
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useSessionDraft(): SessionDraft | null {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "");
  return useMemo(() => parseDraft(raw), [raw]);
}

export function saveSessionDraft(
  draft: Omit<SessionDraft, "savedAt"> & { savedAt?: string },
): boolean {
  const ok = saveDraft(draft);
  if (ok) emit();
  return ok;
}

export function clearSessionDraft(): void {
  clearDraft();
  emit();
}
