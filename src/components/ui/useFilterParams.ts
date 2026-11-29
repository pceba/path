"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

/**
 * Filter state kept in the URL search params (`?industria=consultoria&q=...`), so a filtered view
 * can be shared and survives a reload. Updates use `router.replace` with `scroll: false`: no
 * history entry per click and no jump to the top.
 *
 * `useSearchParams` makes a statically rendered page bail out to the client, so the component
 * that calls this hook must sit inside a `<Suspense>` boundary.
 */
export function useFilterParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const query = params.toString();

  const get = useCallback((key: string) => params.get(key), [params]);

  /** Sets or clears (`null` or empty string) one or more keys in a single navigation. */
  const set = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(query);
      for (const [key, value] of Object.entries(updates)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [query, pathname, router],
  );

  return { get, set };
}
