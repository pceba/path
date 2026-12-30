import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getWatchlistServerSnapshot,
  getWatchlistSnapshot,
  parseWatchlist,
  programmeKey,
  readWatchlist,
  saveWatchlist,
  subscribeWatchlist,
  toggleWatched,
  WATCHLIST_EVENT,
  WATCHLIST_STORAGE_KEY,
} from "./watchlist";

function createMockWindow(options: { throwOnGet?: boolean; throwOnSet?: boolean } = {}) {
  const store = new Map<string, string>();
  const target = new EventTarget();

  const localStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      if (options.throwOnGet) throw new Error("SecurityError");
      return store.get(key) ?? null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      if (options.throwOnSet) throw new Error("QuotaExceededError");
      store.delete(key);
    },
    setItem(key: string, value: string) {
      if (options.throwOnSet) throw new Error("QuotaExceededError");
      store.set(key, value);
    },
  };

  const mockWindow = {
    localStorage,
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
  };

  vi.stubGlobal("window", mockWindow);
  return { mockWindow, store, target };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("calendar watchlist", () => {
  it("builds canonical programme keys", () => {
    expect(programmeKey({ firm: "Boston Consulting Group (BCG)", programme: "internship" })).toBe(
      "Boston Consulting Group (BCG)::internship",
    );
    expect(programmeKey({ firm: "Alantra", programme: "graduate" })).toBe("Alantra::graduate");
  });

  it("parses and deduplicates raw storage values safely", () => {
    expect(parseWatchlist(null)).toEqual([]);
    expect(parseWatchlist("not-json")).toEqual([]);
    expect(parseWatchlist('{"bad":true}')).toEqual([]);
    expect(
      parseWatchlist(JSON.stringify(["A::internship", "A::internship", "", 42, " B::graduate "])),
    ).toEqual(["A::internship", "B::graduate"]);
  });

  it("is SSR-safe when window is undefined", () => {
    expect(typeof window).toBe("undefined");
    expect(getWatchlistServerSnapshot()).toEqual([]);
    expect(readWatchlist()).toEqual([]);
    const unsub = subscribeWatchlist(() => {});
    expect(() => unsub()).not.toThrow();
    const res = toggleWatched("BCG::internship");
    expect(res.persisted).toBe(false);
    expect(res.watched).toBe(true);
    saveWatchlist([]);
  });

  it("toggles, deduplicates, and persists under path:calendar-watchlist:v1", () => {
    const { store } = createMockWindow();
    const key = programmeKey({ firm: "Bain & Company", programme: "internship" });

    expect(readWatchlist()).toEqual([]);
    expect(readWatchlist().includes(key)).toBe(false);

    const added = toggleWatched(key);
    expect(added.watched).toBe(true);
    expect(added.persisted).toBe(true);
    expect(added.items).toEqual([key]);
    expect(store.get(WATCHLIST_STORAGE_KEY)).toBe(JSON.stringify([key]));
    expect(readWatchlist().includes(key)).toBe(true);

    // Snapshot is referentially stable when nothing changes
    expect(getWatchlistSnapshot()).toBe(getWatchlistSnapshot());

    // Saving duplicates keeps only unique keys
    expect(saveWatchlist([key, key, "Alantra::graduate"])).toBe(true);
    expect(readWatchlist()).toEqual([key, "Alantra::graduate"]);

    // Toggling removes the key
    const removed = toggleWatched(key);
    expect(removed.watched).toBe(false);
    expect(removed.persisted).toBe(true);
    expect(removed.items).toEqual(["Alantra::graduate"]);

    // Clearing removes storage key cleanly
    expect(saveWatchlist([])).toBe(true);
    expect(readWatchlist()).toEqual([]);
    expect(store.has(WATCHLIST_STORAGE_KEY)).toBe(false);
  });

  it("dispatches events and notifies subscribeWatchlist on same-tab and storage updates", () => {
    const { mockWindow, store } = createMockWindow();
    const listener = vi.fn();
    const domListener = vi.fn();

    mockWindow.addEventListener(WATCHLIST_EVENT, domListener);
    const unsubscribe = subscribeWatchlist(listener);

    toggleWatched("Alantra::internship");
    expect(listener).toHaveBeenCalledTimes(1);
    expect(domListener).toHaveBeenCalledTimes(1);

    // Simulate cross-tab storage event for our key
    store.set(WATCHLIST_STORAGE_KEY, JSON.stringify(["Alantra::internship", "KPMG::graduate"]));
    const storageEvent = Object.assign(new Event("storage"), { key: WATCHLIST_STORAGE_KEY });
    mockWindow.dispatchEvent(storageEvent);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(readWatchlist()).toEqual(["Alantra::internship", "KPMG::graduate"]);

    // Unrelated storage key should not fire listener
    const unrelatedEvent = Object.assign(new Event("storage"), { key: "other:key" });
    mockWindow.dispatchEvent(unrelatedEvent);
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    mockWindow.removeEventListener(WATCHLIST_EVENT, domListener);
    toggleWatched("Alantra::internship");
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("handles blocked localStorage (private mode) without throwing", () => {
    createMockWindow({ throwOnSet: true });
    const key = "Cuatrecasas::internship";
    const res = toggleWatched(key);
    expect(res.watched).toBe(true);
    expect(res.persisted).toBe(false);
    expect(res.items).toEqual([key]);
    expect(readWatchlist().includes(key)).toBe(true);

    createMockWindow({ throwOnGet: true, throwOnSet: true });
    expect(readWatchlist()).toEqual([]);
    expect(saveWatchlist([])).toBe(false);
  });
});
