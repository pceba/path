import type { Profile } from "@/lib/generated/Profile";
import { toUiIndustry } from "./industries";

/** Minimal programme metadata needed on the client to map watched keys to alert industries. */
export interface CalendarProgrammeRef {
  key: string;
  firm: string;
  industry: string;
}

export interface AlertFormValues {
  industries: string[]; // UI slugs
  roles: string;
  skills: string;
  locations: string;
  remote: "any" | "remote" | "onsite";
  includeFollowedCompanies?: boolean;
}

type PrefillSource =
  | "none"
  | "account"
  | "profile"
  | "watchlist"
  | "both"
  | "account-profile"
  | "account-watchlist"
  | "all";

export interface WatchlistPrefill {
  industries: string[];
  firms: string[];
}

export interface MergedAlertPrefill {
  values: AlertFormValues;
  source: PrefillSource;
  watchedFirms: string[];
}

function dedupeStrings(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of values) {
    if (!item || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out;
}

/**
 * Maps browser-saved watchlist keys (`${firm}::${programme}`) to canonical UI industry slugs
 * and unique firm names using calendar metadata. Unknown or stale keys are ignored safely.
 */
export function deriveWatchlistPrefill(
  watchedKeys: readonly string[],
  programmes: readonly CalendarProgrammeRef[],
): WatchlistPrefill {
  if (watchedKeys.length === 0 || programmes.length === 0) {
    return { industries: [], firms: [] };
  }

  const byKey = new Map<string, CalendarProgrammeRef>();
  for (const p of programmes) {
    byKey.set(p.key, p);
  }

  const industries: string[] = [];
  const firms: string[] = [];
  for (const key of watchedKeys) {
    const match = byKey.get(key);
    if (!match) continue;
    const uiIndustry = toUiIndustry(match.industry);
    if (uiIndustry && !industries.includes(uiIndustry)) {
      industries.push(uiIndustry);
    }
    if (match.firm && !firms.includes(match.firm)) {
      firms.push(match.firm);
    }
  }

  return { industries, firms };
}

/**
 * Merges saved onboarding sectors, Encaje profile data, and calendar watchlist industries into
 * initial alert form values. An explicit `initial.industries` value (e.g. `?industria=`) takes
 * priority over `accountIndustries`. Deduplicates industries while preserving order.
 */
export function mergeAlertPrefill({
  initial,
  accountIndustries = [],
  profile,
  watchedKeys,
  programmes,
}: {
  initial: AlertFormValues;
  accountIndustries?: readonly string[];
  profile: Profile | null;
  watchedKeys: readonly string[];
  programmes: readonly CalendarProgrammeRef[];
}): MergedAlertPrefill {
  const watchlist = deriveWatchlistPrefill(watchedKeys, programmes);
  const effectiveAccountIndustries =
    initial.industries.length === 0
      ? dedupeStrings(accountIndustries.flatMap((i) => toUiIndustry(i) ?? []))
      : [];
  const hasAccount = effectiveAccountIndustries.length > 0;
  const hasProfile = profile !== null;
  const hasWatchlist = watchlist.industries.length > 0;

  if (!hasAccount && !hasProfile && !hasWatchlist) {
    return { values: initial, source: "none", watchedFirms: [] };
  }

  const profileIndustries = profile ? profile.industries.flatMap((i) => toUiIndustry(i) ?? []) : [];
  const mergedIndustries = dedupeStrings([
    ...initial.industries,
    ...effectiveAccountIndustries,
    ...profileIndustries,
    ...watchlist.industries,
  ]);

  const values: AlertFormValues = {
    industries: mergedIndustries,
    roles: initial.roles.trim()
      ? initial.roles
      : profile
        ? profile.roles.join(", ")
        : initial.roles,
    skills: initial.skills.trim()
      ? initial.skills
      : profile
        ? profile.skills.join(", ")
        : initial.skills,
    locations: initial.locations.trim()
      ? initial.locations
      : profile
        ? profile.locations.join(", ")
        : initial.locations,
    remote: initial.remote !== "any" ? initial.remote : profile ? profile.remote : initial.remote,
    ...(initial.includeFollowedCompanies !== undefined
      ? { includeFollowedCompanies: initial.includeFollowedCompanies }
      : {}),
  };

  const source: PrefillSource =
    hasAccount && hasProfile && hasWatchlist
      ? "all"
      : hasAccount && hasProfile
        ? "account-profile"
        : hasAccount && hasWatchlist
          ? "account-watchlist"
          : hasProfile && hasWatchlist
            ? "both"
            : hasAccount
              ? "account"
              : hasProfile
                ? "profile"
                : "watchlist";

  return { values, source, watchedFirms: watchlist.firms };
}
