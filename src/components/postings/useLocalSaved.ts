"use client";

import { createLocalStoreHook } from "@/lib/browser/create-local-store-hook";
import { clearLocal, parseStored, saveLocal, serialize, STORAGE_KEY } from "@/lib/saved/store";
import type { SavedItem } from "@/lib/saved/types";

const EVENT = "path:saved";

/**
 * The saves of a visitor without an account. `items` is `null` until the browser has hydrated
 * (so the server and the first client frame render the same) and `persisted` is false when the
 * browser refused to store.
 */
export const useLocalSaved = createLocalStoreHook<SavedItem>({
  storageKey: STORAGE_KEY,
  event: EVENT,
  parseStored,
  serialize,
  saveLocal,
  clearLocal,
});
