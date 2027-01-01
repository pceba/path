import type { SupabaseClient } from "@supabase/supabase-js";
import { MAX_FOLLOWED, type FollowedCompany } from "./companies-types";
import { validateFollowedCompany } from "./companies-validate";
import { MAX_SAVED, type SavedItem } from "./types";
import { validateSaved } from "./validate";

/**
 * Fetches the signed-in user's saved postings, newest first (RLS-scoped).
 * Expects an already authenticated server client; returns `null` if unreadable.
 */
export async function fetchSavedItems(supabase: SupabaseClient): Promise<SavedItem[] | null> {
  const { data, error } = await supabase
    .from("saved_items")
    .select("id, ref, data, created_at")
    .eq("kind", "posting")
    .order("created_at", { ascending: false })
    .limit(MAX_SAVED);
  if (error) return null;
  return (data ?? []).flatMap((row) => {
    const checked = validateSaved(row);
    return checked.ok
      ? [
          {
            id: row.id as string,
            kind: "posting" as const,
            ...checked.value,
            created_at: row.created_at as string,
          },
        ]
      : [];
  });
}

/**
 * Fetches the signed-in user's followed companies, newest first (RLS-scoped).
 * Validates every `ref` against curated `COMPANIES` and returns `null` if unreadable.
 */
export async function fetchFollowedCompanies(
  supabase: SupabaseClient,
): Promise<FollowedCompany[] | null> {
  const { data, error } = await supabase
    .from("saved_items")
    .select("id, ref, data, created_at")
    .eq("kind", "company")
    .order("created_at", { ascending: false })
    .limit(MAX_FOLLOWED);
  if (error) return null;
  return (data ?? []).flatMap((row) => {
    const checked = validateFollowedCompany(row);
    return checked.ok
      ? [
          {
            id: row.id as string,
            kind: "company" as const,
            ...checked.value,
            created_at: row.created_at as string,
          },
        ]
      : [];
  });
}
