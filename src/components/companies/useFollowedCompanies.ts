"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { toast } from "@/components/ui/Toast";
import { hasSessionCookie } from "@/components/ui/session-state";
import { useHydrated } from "@/lib/browser/use-hydrated";
import {
  followCompany,
  listFollowedCompanies,
  unfollowCompany,
} from "@/lib/saved/companies-actions";
import { withFollowed, withoutFollowed } from "@/lib/saved/companies-store";
import { useLocalFollowed } from "./useLocalFollowed";

export type FollowableCompany = {
  slug: string;
  name: string;
  kind: string;
};

const GENERIC = "No hemos podido guardar los cambios. Inténtalo de nuevo.";
const NO_STORAGE =
  "No lo hemos guardado: tu navegador no deja guardar datos. Prueba en una ventana normal, no privada.";

// Shared in-memory account state so multiple follow controls on the same page (e.g. header +
// hint + similar cards, or directory + cards) stay in sync with a single fetch on static routes.
type AccountCache = {
  slugs: ReadonlySet<string>;
  loaded: boolean;
  lapsed: boolean;
};

let accountCache: AccountCache = { slugs: new Set(), loaded: false, lapsed: false };
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emitAccount() {
  for (const l of listeners) l();
}

function subscribeAccount(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function snapshotAccount(): AccountCache {
  return accountCache;
}

function setCache(next: AccountCache) {
  accountCache = next;
  emitAccount();
}

function ensureAccountLoaded() {
  if (accountCache.loaded || accountCache.lapsed || inflight) return;
  inflight = listFollowedCompanies()
    .then((res) => {
      if (res.signedOut) {
        setCache({ slugs: new Set(), loaded: true, lapsed: true });
      } else {
        const merged = new Set(accountCache.slugs);
        for (const s of res.slugs) merged.add(s);
        setCache({ slugs: merged, loaded: true, lapsed: false });
      }
    })
    .catch(() => {
      /* keep current in-memory state if network fails */
    })
    .finally(() => {
      inflight = null;
    });
}

export interface UseFollowedCompaniesOptions {
  /**
   * Explicit auth state from a dynamic Server Component. Omit on statically rendered routes
   * (`/empresas`, `/empresas/[slug]`) so the hook detects a session cookie and hydrates once.
   */
  signedIn?: boolean;
  /** Initial followed slugs hydrated on the server for dynamic routes. */
  initialSlugs?: readonly string[];
}

/**
 * «Seguir empresa». Signed in, follows live in `saved_items` (`kind = 'company'`); signed out,
 * in this browser under `path.followed.v1`. If the session lapses while the page is open, the
 * click falls back to the browser instead of being lost.
 */
export function useFollowedCompanies({ signedIn, initialSlugs }: UseFollowedCompaniesOptions = {}) {
  const hydrated = useHydrated();
  const local = useLocalFollowed();
  const accountState = useSyncExternalStore(subscribeAccount, snapshotAccount, snapshotAccount);
  const [busy, setBusy] = useState<string | null>(null);

  const cookieSignedIn =
    signedIn === undefined && hydrated && typeof document !== "undefined"
      ? hasSessionCookie(document.cookie)
      : false;

  const isAccount = (signedIn ?? cookieSignedIn) && !accountState.lapsed;

  useEffect(() => {
    if (signedIn && initialSlugs && !accountCache.loaded) {
      setCache({ slugs: new Set(initialSlugs), loaded: true, lapsed: false });
    }
  }, [signedIn, initialSlugs]);

  useEffect(() => {
    if (signedIn !== undefined || !cookieSignedIn || accountState.lapsed) return;
    ensureAccountLoaded();
  }, [signedIn, cookieSignedIn, accountState.lapsed]);

  const localSlugs = useMemo(() => new Set((local.items ?? []).map((i) => i.ref)), [local.items]);
  const slugs = isAccount ? accountState.slugs : localSlugs;

  const toggleInBrowser = useCallback(
    (company: FollowableCompany, following: boolean) => {
      const items = local.items ?? [];
      if (following) {
        const next = withFollowed(items, {
          kind: "company",
          ref: company.slug,
          data: { name: company.name, kind: company.kind },
          created_at: new Date().toISOString(),
        });
        if (next === items) return toast(`Ya sigues a ${company.name}.`);
        if (!local.save(next)) return toast(NO_STORAGE);
        toast(
          `Sigues a ${company.name} en este navegador. Con una cuenta se sincroniza y entra en tus avisos.`,
        );
      } else {
        local.save(withoutFollowed(items, company.slug));
        toast(`Has dejado de seguir a ${company.name}.`);
      }
    },
    [local],
  );

  const toggle = useCallback(
    async (company: FollowableCompany) => {
      if (busy) return;
      const following = !slugs.has(company.slug);
      if (!isAccount) return toggleInBrowser(company, following);

      setBusy(company.slug);
      try {
        const result = following
          ? await followCompany(company.slug)
          : await unfollowCompany(company.slug);
        if (result.signedOut) {
          setCache({ slugs: new Set(), loaded: true, lapsed: true });
          return toggleInBrowser(company, following);
        }
        if (result.error) return toast(result.error);
        const next = new Set(accountCache.slugs);
        if (following) next.add(company.slug);
        else next.delete(company.slug);
        setCache({ slugs: next, loaded: true, lapsed: false });
        toast(following ? `Sigues a ${company.name}.` : `Has dejado de seguir a ${company.name}.`);
      } catch {
        toast(GENERIC);
      } finally {
        setBusy(null);
      }
    },
    [busy, isAccount, slugs, toggleInBrowser],
  );

  const setAccountSlugs = useCallback((next: string[]) => {
    setCache({ slugs: new Set(next), loaded: true, lapsed: false });
  }, []);

  return {
    slugs,
    ready: isAccount ? accountState.loaded : local.items !== null,
    isAccount,
    busy,
    toggle,
    setAccountSlugs,
  };
}
