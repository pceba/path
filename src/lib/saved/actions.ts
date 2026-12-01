"use server";

import { createClient } from "@/lib/supabase/server";
import { MAX_SAVED, type SavedItem } from "./types";
import { isWebLink, validateSaved } from "./validate";

const NOT_SIGNED_IN = "Inicia sesión para guardar en tu cuenta.";
const GENERIC = "No hemos podido guardar los cambios. Inténtalo de nuevo.";
const FULL = `Has llegado al máximo de ${MAX_SAVED} ofertas guardadas. Quita alguna para guardar otra.`;
/** Postgres unique_violation: the posting is already saved, which is the state we wanted. */
const UNIQUE_VIOLATION = "23505";

/** `signedOut` tells the caller to fall back to this browser's storage. */
export type SaveResult = { error: string | null; duplicate?: boolean; signedOut?: boolean };
export type ImportResult = { error: string | null; refs?: string[] };

async function authed() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user ? { supabase, userId: data.user.id } : null;
}

/** «Guardar oferta», signed in. Saving twice is not an error: the second call changes nothing. */
export async function savePosting(input: unknown): Promise<SaveResult> {
  const auth = await authed();
  if (!auth) return { error: NOT_SIGNED_IN, signedOut: true };
  const checked = validateSaved(input);
  if (!checked.ok) return { error: GENERIC };
  const { count, error: countError } = await auth.supabase
    .from("saved_items")
    .select("id", { count: "exact", head: true })
    .eq("kind", "posting");
  if (countError) return { error: GENERIC };
  if ((count ?? 0) >= MAX_SAVED) return { error: FULL };
  const { error } = await auth.supabase.from("saved_items").insert({
    user_id: auth.userId,
    kind: "posting",
    ref: checked.value.ref,
    data: checked.value.data,
  });
  if (error?.code === UNIQUE_VIOLATION) return { error: null, duplicate: true };
  return { error: error ? GENERIC : null };
}

/** Removes one saved posting (RLS leaves only the caller's own rows to match). */
export async function unsavePosting(ref: unknown): Promise<SaveResult> {
  const auth = await authed();
  if (!auth) return { error: NOT_SIGNED_IN, signedOut: true };
  if (typeof ref !== "string" || !isWebLink(ref)) return { error: GENERIC };
  const { error } = await auth.supabase
    .from("saved_items")
    .delete()
    .eq("kind", "posting")
    .eq("ref", ref);
  return { error: error ? GENERIC : null };
}

/**
 * Explicit import of the saves held in this browser, once: links already in the account are
 * skipped (`on conflict do nothing`), invalid entries are dropped, never fixed. The reply lists
 * the links now saved so the page can show them without another round trip.
 */
export async function importSaved(input: unknown): Promise<ImportResult> {
  const auth = await authed();
  if (!auth) return { error: NOT_SIGNED_IN };
  if (!Array.isArray(input)) return { error: GENERIC };
  const seen = new Set<string>();
  const drafts = input.slice(0, MAX_SAVED).flatMap((raw) => {
    const checked = validateSaved(raw);
    if (!checked.ok || seen.has(checked.value.ref)) return [];
    seen.add(checked.value.ref);
    return [checked.value];
  });

  const { data: existing, error: readError } = await auth.supabase
    .from("saved_items")
    .select("ref")
    .eq("kind", "posting");
  if (readError) return { error: GENERIC };
  const have = new Set((existing ?? []).map((r) => r.ref as string));
  const fresh = drafts.filter((d) => !have.has(d.ref)).slice(0, Math.max(0, MAX_SAVED - have.size));
  if (fresh.length > 0) {
    const { error } = await auth.supabase.from("saved_items").upsert(
      fresh.map((d) => ({ user_id: auth.userId, kind: "posting", ref: d.ref, data: d.data })),
      { onConflict: "user_id,kind,ref", ignoreDuplicates: true },
    );
    if (error) return { error: GENERIC };
  }
  return { error: null, refs: [...have, ...fresh.map((d) => d.ref)] };
}

/** The saved postings of the signed-in user, newest first (RLS-scoped). `null` if unreadable. */
export async function listSaved(): Promise<SavedItem[] | null> {
  const auth = await authed();
  if (!auth) return null;
  const { data, error } = await auth.supabase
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
