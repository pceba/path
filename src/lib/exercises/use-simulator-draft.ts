"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  clearSimulatorDraft as clearDraftStorage,
  parseSimulatorDraft,
  saveSimulatorDraft as saveDraftStorage,
  simulatorDraftKey,
  type SimulatorDraft,
} from "./simulator-draft";

/**
 * SSR-safe React view of a simulator's tab-scoped draft in `sessionStorage`.
 * Uses `useSyncExternalStore` so server render and initial hydration stay equal (empty),
 * then switches cleanly to the stored draft if present.
 */
const listenersBySlug = new Map<string, Set<() => void>>();

function emit(industrySlug: string) {
  listenersBySlug.get(industrySlug)?.forEach((listener) => listener());
}

export function useSimulatorDraft<TPayload = Record<string, unknown>>(
  industrySlug: string,
  maxStep: number,
  validatePayload?: (rawPayload: unknown) => TPayload | null,
): SimulatorDraft<TPayload> | null {
  const subscribe = useCallback(
    (cb: () => void) => {
      let set = listenersBySlug.get(industrySlug);
      if (!set) {
        set = new Set();
        listenersBySlug.set(industrySlug, set);
      }
      set.add(cb);
      return () => {
        set?.delete(cb);
        if (set && set.size === 0) {
          listenersBySlug.delete(industrySlug);
        }
      };
    },
    [industrySlug],
  );

  const getSnapshot = useCallback(() => {
    try {
      return sessionStorage.getItem(simulatorDraftKey(industrySlug)) ?? "";
    } catch {
      return "";
    }
  }, [industrySlug]);

  const raw = useSyncExternalStore(subscribe, getSnapshot, () => "");

  return useMemo(
    () => parseSimulatorDraft(raw, maxStep, validatePayload),
    [raw, maxStep, validatePayload],
  );
}

export function saveSimulatorDraft<TPayload>(
  industrySlug: string,
  draft: Omit<SimulatorDraft<TPayload>, "version" | "savedAt"> & { savedAt?: string },
): boolean {
  const ok = saveDraftStorage(industrySlug, draft);
  if (ok) emit(industrySlug);
  return ok;
}

export function clearSimulatorDraft(industrySlug: string): void {
  clearDraftStorage(industrySlug);
  emit(industrySlug);
}
