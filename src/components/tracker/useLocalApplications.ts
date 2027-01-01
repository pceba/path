"use client";

import { useCallback } from "react";
import { createLocalStoreHook } from "@/lib/browser/create-local-store-hook";
import {
  APPLICATIONS_EVENT,
  clearLocal,
  parseStored,
  saveLocal,
  serialize,
  STORAGE_KEY,
} from "@/lib/tracker/store";
import type { Application } from "@/lib/tracker/types";

const useLocalApplicationsStore = createLocalStoreHook<Application>({
  storageKey: STORAGE_KEY,
  event: APPLICATIONS_EVENT,
  parseStored,
  serialize,
  saveLocal,
  clearLocal,
});

/**
 * The entries of a visitor without an account. `items` is `null` until the browser has hydrated
 * (so server and client render the same first frame) and `persisted` is false when storage failed.
 */
export function useLocalApplications() {
  const { items, save: saveStore, clear, persisted } = useLocalApplicationsStore();

  const save = useCallback(
    (next: Application[]): void => {
      saveStore(next);
    },
    [saveStore],
  );

  return { items, save, clear, persisted };
}
