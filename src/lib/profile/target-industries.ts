import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveIndustryMeta, type IndustrySlug } from "../../../content/catalog-meta";
import { toDbIndustry, toUiIndustry } from "@/lib/alerts/industries";
import type { Industry } from "@/lib/generated/Industry";

/** Normalized saved onboarding sectors in both canonical Spanish UI slugs and Rust engine IDs. */
export type NormalizedTargetIndustries = {
  /** Canonical Spanish slugs (e.g. `consultoria`, `banca-de-inversion`), deduplicated in order. */
  slugs: IndustrySlug[];
  /** Rust engine / DB identifiers (e.g. `consulting`, `investment-banking`), deduplicated in order. */
  engine: Industry[];
};

/**
 * Normalizes raw `profiles.target_industries` values (canonical Spanish slugs or Rust/DB English
 * identifiers) into deduplicated, order-preserving canonical Spanish slugs and Rust engine IDs.
 * Unknown, empty, or non-string entries are dropped silently.
 */
export function normalizeTargetIndustries(
  values: readonly unknown[] | null | undefined,
): NormalizedTargetIndustries {
  const slugs: IndustrySlug[] = [];
  const engine: Industry[] = [];

  for (const raw of values ?? []) {
    if (typeof raw !== "string") continue;
    const trimmed = raw.trim().toLowerCase();
    if (!trimmed) continue;

    const meta = resolveIndustryMeta(trimmed);
    const uiSlug = meta?.slug ?? (toUiIndustry(trimmed) as IndustrySlug | null);
    if (!uiSlug) continue;

    if (!slugs.includes(uiSlug)) {
      slugs.push(uiSlug);
    }

    const dbIndustry = toDbIndustry(uiSlug) ?? meta?.rust ?? null;
    if (dbIndustry && !engine.includes(dbIndustry)) {
      engine.push(dbIndustry);
    }
  }

  return { slugs, engine };
}

/**
 * Reads `profiles.target_industries` for the signed-in user through RLS and returns normalized
 * canonical slugs and Rust engine identifiers. Fails closed to empty arrays on any read error
 * without logging personal data.
 */
export async function fetchTargetIndustries(
  supabase: SupabaseClient,
  userId: string,
): Promise<NormalizedTargetIndustries> {
  const { data, error } = await supabase
    .from("profiles")
    .select("target_industries")
    .eq("id", userId)
    .maybeSingle();

  if (error || !data || !Array.isArray(data.target_industries)) {
    return { slugs: [], engine: [] };
  }

  return normalizeTargetIndustries(data.target_industries);
}
