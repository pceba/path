"use client";

import { useEffect, useMemo, useState } from "react";
import { hasSessionCookie } from "@/components/ui/session-state";
import { useHydrated } from "@/lib/browser/use-hydrated";
import { listTrackedApplications } from "@/lib/tracker/actions";
import type { TrackedApplicationSummary } from "@/lib/tracker/tracked-applications";
import { useLocalApplications } from "./useLocalApplications";

export interface UseTrackedApplicationsResult {
  items: TrackedApplicationSummary[];
  isAccount: boolean;
}

/**
 * Static-route tracked applications loader for `/preparacion/cv/revisar`.
 * - Signed-out visitors read `useLocalApplications` with zero network calls.
 * - Signed-in visitors (detected via `hasSessionCookie`) hydrate compact rows once from
 *   `listTrackedApplications` without making the page dynamic.
 */
export function useTrackedApplications(): UseTrackedApplicationsResult {
  const hydrated = useHydrated();
  const local = useLocalApplications();
  const [remote, setRemote] = useState<TrackedApplicationSummary[]>([]);
  const [lapsed, setLapsed] = useState(false);

  const cookieSignedIn =
    hydrated && typeof document !== "undefined" ? hasSessionCookie(document.cookie) : false;

  const isAccount = cookieSignedIn && !lapsed;

  useEffect(() => {
    if (!cookieSignedIn || lapsed) return;
    let cancelled = false;
    void listTrackedApplications()
      .then((result) => {
        if (cancelled) return;
        if (result.signedOut) {
          setLapsed(true);
          return;
        }
        setRemote(result.items);
      })
      .catch(() => {
        // Leave current in-memory state intact if the network request fails.
      });
    return () => {
      cancelled = true;
    };
  }, [cookieSignedIn, lapsed]);

  const items = useMemo<TrackedApplicationSummary[]>(() => {
    if (isAccount) return remote;
    if (!local.items || local.items.length === 0) return [];
    return local.items.map((a) => ({
      id: a.id,
      firm: a.firm,
      role: a.role,
      industry: a.industry,
      stage: a.stage,
    }));
  }, [isAccount, remote, local.items]);

  return { items, isAccount };
}
