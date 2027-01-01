"use server";

import { getServerAuth } from "@/lib/supabase/server";
import { MAX_FOLLOWED } from "./companies-types";
import { validateFollowedCompany } from "./companies-validate";

const NOT_SIGNED_IN = "Inicia sesión para seguir empresas en tu cuenta.";
const GENERIC = "No hemos podido guardar los cambios. Inténtalo de nuevo.";
const FULL = `Has llegado al máximo de ${MAX_FOLLOWED} empresas seguidas. Deja de seguir alguna para añadir otra.`;
/** Postgres unique_violation: the company is already followed, which is the state we wanted. */
const UNIQUE_VIOLATION = "23505";

/** `signedOut` tells the caller to fall back to this browser's storage. */
export type FollowResult = { error: string | null; duplicate?: boolean; signedOut?: boolean };
export type FollowListResult = { slugs: string[]; signedOut?: boolean };
export type FollowImportResult = { error: string | null; slugs?: string[] };

async function authed() {
  const { supabase, user } = await getServerAuth();
  return supabase && user ? { supabase, userId: user.id } : null;
}

/** Compact list of followed company slugs for static public routes to hydrate once when signed in. */
export async function listFollowedCompanies(): Promise<FollowListResult> {
  const auth = await authed();
  if (!auth) return { slugs: [], signedOut: true };
  const { data, error } = await auth.supabase
    .from("saved_items")
    .select("ref")
    .eq("kind", "company")
    .order("created_at", { ascending: false })
    .limit(MAX_FOLLOWED);
  if (error) return { slugs: [] };
  const slugs = (data ?? []).flatMap((row) => {
    const checked = validateFollowedCompany(row.ref);
    return checked.ok ? [checked.value.ref] : [];
  });
  return { slugs };
}

/** «Seguir empresa», signed in. Following twice is not an error: the second call changes nothing. */
export async function followCompany(input: unknown): Promise<FollowResult> {
  const auth = await authed();
  if (!auth) return { error: NOT_SIGNED_IN, signedOut: true };
  const checked = validateFollowedCompany(input);
  if (!checked.ok) return { error: GENERIC };
  const { count, error: countError } = await auth.supabase
    .from("saved_items")
    .select("id", { count: "exact", head: true })
    .eq("kind", "company");
  if (countError) return { error: GENERIC };
  if ((count ?? 0) >= MAX_FOLLOWED) return { error: FULL };
  const { error } = await auth.supabase.from("saved_items").insert({
    user_id: auth.userId,
    kind: "company",
    ref: checked.value.ref,
    data: checked.value.data,
  });
  if (error?.code === UNIQUE_VIOLATION) return { error: null, duplicate: true };
  return { error: error ? GENERIC : null };
}

/** «Dejar de seguir», signed in (RLS leaves only the caller's own rows to match). */
export async function unfollowCompany(slug: unknown): Promise<FollowResult> {
  const auth = await authed();
  if (!auth) return { error: NOT_SIGNED_IN, signedOut: true };
  const checked = validateFollowedCompany(slug);
  if (!checked.ok) return { error: GENERIC };
  const { error } = await auth.supabase
    .from("saved_items")
    .delete()
    .eq("kind", "company")
    .eq("ref", checked.value.ref);
  return { error: error ? GENERIC : null };
}

/**
 * Explicit import of browser-followed employers into `saved_items` (`kind = 'company'`).
 * Existing rows are skipped (`on conflict do nothing`), unknown slugs are dropped, and the
 * per-user cap (`MAX_FOLLOWED`) is enforced.
 */
export async function importFollowedCompanies(input: unknown): Promise<FollowImportResult> {
  const auth = await authed();
  if (!auth) return { error: NOT_SIGNED_IN };
  if (!Array.isArray(input)) return { error: GENERIC };
  const seen = new Set<string>();
  const drafts = input.slice(0, MAX_FOLLOWED).flatMap((raw) => {
    const checked = validateFollowedCompany(raw);
    if (!checked.ok || seen.has(checked.value.ref)) return [];
    seen.add(checked.value.ref);
    return [checked.value];
  });

  const { data: existing, error: readError } = await auth.supabase
    .from("saved_items")
    .select("ref")
    .eq("kind", "company");
  if (readError) return { error: GENERIC };
  const have = new Set((existing ?? []).map((r) => r.ref as string));
  const fresh = drafts
    .filter((d) => !have.has(d.ref))
    .slice(0, Math.max(0, MAX_FOLLOWED - have.size));
  if (fresh.length > 0) {
    const { error } = await auth.supabase.from("saved_items").upsert(
      fresh.map((d) => ({ user_id: auth.userId, kind: "company", ref: d.ref, data: d.data })),
      { onConflict: "user_id,kind,ref", ignoreDuplicates: true },
    );
    if (error) return { error: GENERIC };
  }
  return { error: null, slugs: [...have, ...fresh.map((d) => d.ref)] };
}
