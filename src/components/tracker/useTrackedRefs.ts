"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { hasSessionCookie } from "@/components/ui/session-state";
import { useHydrated } from "@/lib/browser/use-hydrated";
import type { Programme } from "@/lib/calendar/types";
import type { TrackedFirm } from "@/lib/companies/tracker";
import { listTrackedRefs } from "@/lib/tracker/actions";
import {
  buildTrackedIndex,
  EMPTY_TRACKED_INDEX,
  getCompanyStage,
  getPostingStage,
  getProgrammeStage,
  type TrackedIndex,
  type TrackedRef,
} from "@/lib/tracker/tracked-refs";
import type { Stage } from "@/lib/tracker/types";
import { useLocalApplications } from "./useLocalApplications";

export interface UseTrackedRefsOptions {
  /**
   * Explicit auth state from a dynamic Server Component (`/ofertas`, `/encaje`, `/cuenta/guardados`).
   * Omit on statically rendered routes (`/calendario`, `/empresas/[slug]`) so the hook detects a
   * session cookie on the client and hydrates once via `listTrackedRefs`.
   */
  signedIn?: boolean;
  /** Initial tracked refs hydrated on the server for dynamic routes. */
  initialRefs?: readonly TrackedRef[];
}

export interface UseTrackedRefsResult {
  /** Current lookup index for the active storage (account or browser). */
  index: TrackedIndex;
  /** True when the hook is currently backed by the signed-in account. */
  isAccount: boolean;
  /** Look up a posting or saved item by URL. */
  getPostingStage: (url: string | null | undefined) => Stage | undefined;
  /** Look up a calendar programme by firm and `(calendario)` role. */
  getProgrammeStage: (programme: Pick<Programme, "firm" | "programme">) => Stage | undefined;
  /** Look up a company profile by firm (`role === null`) or careers URL. */
  getCompanyStage: (firm: Pick<TrackedFirm, "name" | "careers">) => Stage | undefined;
  /** Record a newly added or duplicate item immediately in the in-memory account map. */
  markTracked: (ref: TrackedRef) => void;
  /** Switch to browser storage when a server action reports the session lapsed. */
  markLapsed: () => void;
}

/**
 * Shared tracked-status lookup for all discovery surfaces.
 * - Dynamic routes pass `signedIn` and server-hydrated `initialRefs` (zero extra client requests).
 * - Static routes omit `signedIn`: signed-out visitors read `useLocalApplications` with zero
 *   network calls, while signed-in visitors (detected via `hasSessionCookie`) hydrate once from
 *   `listTrackedRefs`.
 */
export function useTrackedRefs({
  signedIn,
  initialRefs,
}: UseTrackedRefsOptions = {}): UseTrackedRefsResult {
  const hydrated = useHydrated();
  const local = useLocalApplications();
  const [remote, setRemote] = useState<TrackedRef[]>(() => (initialRefs ? [...initialRefs] : []));
  const [lapsed, setLapsed] = useState(false);

  const cookieSignedIn =
    signedIn === undefined && hydrated && typeof document !== "undefined"
      ? hasSessionCookie(document.cookie)
      : false;

  const isAccount = (signedIn ?? cookieSignedIn) && !lapsed;

  // On static routes (`signedIn === undefined`), fetch the compact tracked refs once when a
  // session cookie is present. Never runs for signed-out visitors or dynamic routes.
  useEffect(() => {
    if (signedIn !== undefined || !cookieSignedIn || lapsed) return;
    let cancelled = false;
    void listTrackedRefs()
      .then((result) => {
        if (cancelled) return;
        if (result.signedOut) {
          setLapsed(true);
          return;
        }
        // Keep any item marked tracked while the read was in flight, letting server rows take
        // precedence so real stages from the DB win over optimistic defaults.
        setRemote((prev) => (prev.length === 0 ? result.items : [...result.items, ...prev]));
      })
      .catch(() => {
        // Leave current in-memory state intact if the network request fails.
      });
    return () => {
      cancelled = true;
    };
  }, [signedIn, cookieSignedIn, lapsed]);

  const index = useMemo<TrackedIndex>(() => {
    if (isAccount) {
      return remote.length > 0 ? buildTrackedIndex(remote) : EMPTY_TRACKED_INDEX;
    }
    if (!local.items || local.items.length === 0) {
      return EMPTY_TRACKED_INDEX;
    }
    return buildTrackedIndex(local.items);
  }, [isAccount, remote, local.items]);

  const markTracked = useCallback((ref: TrackedRef) => {
    setRemote((prev) => [...prev, ref]);
  }, []);

  const markLapsed = useCallback(() => {
    setLapsed(true);
  }, []);

  const lookupPosting = useCallback(
    (url: string | null | undefined) => getPostingStage(index, url),
    [index],
  );
  const lookupProgramme = useCallback(
    (programme: Pick<Programme, "firm" | "programme">) => getProgrammeStage(index, programme),
    [index],
  );
  const lookupCompany = useCallback(
    (firm: Pick<TrackedFirm, "name" | "careers">) => getCompanyStage(index, firm),
    [index],
  );

  return {
    index,
    isAccount,
    getPostingStage: lookupPosting,
    getProgrammeStage: lookupProgramme,
    getCompanyStage: lookupCompany,
    markTracked,
    markLapsed,
  };
}
