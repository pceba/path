"use client";

import { useSearchParams } from "next/navigation";
import { useCallback } from "react";

/**
 * Filter state kept in the URL search params (`?industria=consultoria&q=...`), so a filtered view
 * can be shared and survives a reload.
 *
 * - `get` reads a param (initial state: keep the live value in `useState`, so a chip click shows
 *   at once instead of waiting for the router).
 * - `set` writes with `history.replaceState`, which Next.js integrates into the router: no server
 *   round trip, no history entry per click and no jump to the top.
 *
 * `useSearchParams` makes a statically rendered page bail out to the client, so the component
 * that calls this hook must sit inside a `<Suspense>` boundary whose fallback is the unfiltered
 * view (that keeps the content in the static HTML).
 */
export function useFilterParams() {
  const params = useSearchParams();
  const get = useCallback((key: string) => params.get(key), [params]);

  /** Sets or clears (`null` or empty string) one or more keys in a single update. */
  const set = useCallback(
    (updates: Record<string, string | null>, options?: { history?: "replace" | "push" }) => {
      // Read the live URL, not a captured copy: two quick updates must not overwrite each other.
      const next = new URLSearchParams(window.location.search);
      for (const key of Object.keys(updates)) next.delete(key);
      for (const [key, value] of Object.entries(updates)) {
        if (value) next.set(key, value);
      }
      const qs = next.toString();
      const url = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
      if (options?.history === "push") {
        window.history.pushState(window.history.state, "", url);
      } else {
        window.history.replaceState(window.history.state, "", url);
      }
    },
    [],
  );

  return { get, set };
}
