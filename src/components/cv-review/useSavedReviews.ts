"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import {
  loadSavedReviews,
  resolveSavedStorage,
  SAVED_REVIEWS_EVENT,
  SAVED_V1_KEY,
  SAVED_V2_KEY,
  type SavedReview,
} from "@/lib/cv-review/saved";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(SAVED_REVIEWS_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(SAVED_REVIEWS_EVENT, onChange);
  };
}

function snapshot(): string {
  try {
    const rawV2 = window.localStorage.getItem(SAVED_V2_KEY) ?? "";
    const rawV1 = rawV2 ? "" : (window.localStorage.getItem(SAVED_V1_KEY) ?? "");
    return `${rawV2}\0${rawV1}`;
  } catch {
    return "\0";
  }
}

/**
 * Reactive reader for `path.cvreview.v2` in the browser. Returns an empty list on the server and
 * stays synchronized across same-tab writes (`SAVED_REVIEWS_EVENT`) and other tabs (`storage`).
 */
export function useSavedReviews(): SavedReview[] {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const resolved = useMemo(() => {
    if (raw === null) return { items: [] as SavedReview[], migrated: false };
    const sep = raw.indexOf("\0");
    const rawV2 = sep >= 0 ? raw.slice(0, sep) : raw;
    const rawV1 = sep >= 0 ? raw.slice(sep + 1) : "";
    return resolveSavedStorage(rawV2 || null, rawV1 || null);
  }, [raw]);

  useEffect(() => {
    if (resolved.migrated) {
      loadSavedReviews();
    }
  }, [resolved.migrated]);

  return resolved.items;
}
