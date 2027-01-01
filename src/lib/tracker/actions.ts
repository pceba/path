"use server";

import { createClient } from "@/lib/supabase/server";
import { toggleChecklistItem } from "./derive";
import { fetchTrackedApplications, fetchTrackedRefs } from "./query";
import type { TrackedApplicationSummary } from "./tracked-applications";
import type { TrackedRef } from "./tracked-refs";
import { LIMITS, MAX_IMPORT, STAGE_SLUGS, type Application, type Stage } from "./types";
import { isValidDate, validateChecklist, validateDraft } from "./validate";

/** Result of a write. `item(s)` are the rows as stored, so the client shows what the DB holds. */
type ItemResult = { error: string | null; item?: Application };
type ItemsResult = { error: string | null; items?: Application[] };

const COLUMNS =
  "id, firm, industry, role, stage, applied_on, next_step, next_step_on, checklist, url, notes, contact_name, contact_role, contact_url_or_email, created_at, updated_at";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const NOT_SIGNED_IN = "Inicia sesión para guardar en tu cuenta.";
const GENERIC = "No hemos podido guardar los cambios. Inténtalo de nuevo.";

async function authed() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user ? supabase : null;
}

export async function addApplication(input: unknown): Promise<ItemResult> {
  const supabase = await authed();
  if (!supabase) return { error: NOT_SIGNED_IN };
  const checked = validateDraft(input);
  if (!checked.ok) return { error: "Revisa los campos del formulario." };
  const { data, error } = await supabase
    .from("applications")
    .insert(checked.value)
    .select(COLUMNS)
    .single();
  return error ? { error: GENERIC } : { error: null, item: data as Application };
}

/** Result of saving a posting: `signedOut` tells the caller to fall back to the local board. */
export type PostingResult = {
  error: string | null;
  duplicate?: boolean;
  signedOut?: boolean;
};

/**
 * «Añadir a candidaturas» from a posting, company, or calendar programme, signed in. Same
 * validation and limits as any entry; postings deduplicate by link, while calendar programmes also
 * match firm and role so two programmes at the same firm sharing one careers URL do not collide.
 */
export async function addPostingApplication(input: unknown): Promise<PostingResult> {
  const supabase = await authed();
  if (!supabase) return { error: NOT_SIGNED_IN, signedOut: true };
  const checked = validateDraft(input);
  if (!checked.ok) return { error: GENERIC };
  const isCalendarRole = Boolean(checked.value.role?.endsWith(" (calendario)"));
  if (isCalendarRole && checked.value.role) {
    let query = supabase
      .from("applications")
      .select("id")
      .eq("firm", checked.value.firm)
      .eq("role", checked.value.role);
    if (checked.value.url) {
      query = query.eq("url", checked.value.url);
    }
    const { data: existing, error: lookupError } = await query.limit(1);
    if (lookupError) return { error: GENERIC };
    if (existing && existing.length > 0) return { error: null, duplicate: true };
  } else if (checked.value.url) {
    const { data: existing, error: lookupError } = await supabase
      .from("applications")
      .select("id")
      .eq("url", checked.value.url)
      .limit(1);
    if (lookupError) return { error: GENERIC };
    if (existing && existing.length > 0) return { error: null, duplicate: true };
  }
  const { error } = await supabase.from("applications").insert(checked.value);
  return { error: error ? GENERIC : null };
}

export async function updateApplication(id: string, input: unknown): Promise<ItemResult> {
  const supabase = await authed();
  if (!supabase) return { error: NOT_SIGNED_IN };
  if (!UUID_RE.test(id)) return { error: GENERIC };
  const checked = validateDraft(input);
  if (!checked.ok) return { error: "Revisa los campos del formulario." };
  const { data, error } = await supabase
    .from("applications")
    .update(checked.value)
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();
  return error || !data ? { error: GENERIC } : { error: null, item: data as Application };
}

export async function moveApplication(
  id: string,
  stage: string,
  appliedOn?: string,
): Promise<ItemResult> {
  const supabase = await authed();
  if (!supabase) return { error: NOT_SIGNED_IN };
  if (!UUID_RE.test(id) || !STAGE_SLUGS.includes(stage as Stage)) return { error: GENERIC };
  if (appliedOn !== undefined && !isValidDate(appliedOn)) return { error: GENERIC };

  const patch: { stage: string; applied_on?: string } = { stage };
  if (stage === "enviada" && appliedOn) {
    const { data: current, error: lookupError } = await supabase
      .from("applications")
      .select("applied_on")
      .eq("id", id)
      .maybeSingle();
    if (lookupError || !current) return { error: GENERIC };
    if (current.applied_on === null) {
      patch.applied_on = appliedOn;
    }
  }

  const { data, error } = await supabase
    .from("applications")
    .update(patch)
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();
  return error || !data ? { error: GENERIC } : { error: null, item: data as Application };
}

export async function toggleChecklistStep(id: string, itemId: string): Promise<ItemResult> {
  const supabase = await authed();
  if (!supabase) return { error: NOT_SIGNED_IN };
  const cleanItemId = typeof itemId === "string" ? itemId.trim() : "";
  if (!UUID_RE.test(id) || cleanItemId === "" || cleanItemId.length > LIMITS.checklistId) {
    return { error: GENERIC };
  }

  const { data: current, error: lookupError } = await supabase
    .from("applications")
    .select("checklist")
    .eq("id", id)
    .maybeSingle();
  if (lookupError || !current) return { error: GENERIC };

  const checked = validateChecklist((current as { checklist?: unknown }).checklist);
  if (!checked.ok) return { error: GENERIC };

  const updated = toggleChecklistItem(checked.value, cleanItemId);
  if (!updated.toggled) return { error: GENERIC };

  const { data, error } = await supabase
    .from("applications")
    .update({
      checklist: updated.checklist,
      next_step: updated.next_step,
      next_step_on: updated.next_step_on,
    })
    .eq("id", id)
    .select(COLUMNS)
    .maybeSingle();
  return error || !data ? { error: GENERIC } : { error: null, item: data as Application };
}

export async function deleteApplication(id: string): Promise<{ error: string | null }> {
  const supabase = await authed();
  if (!supabase) return { error: NOT_SIGNED_IN };
  if (!UUID_RE.test(id)) return { error: GENERIC };
  const { error } = await supabase.from("applications").delete().eq("id", id);
  return { error: error ? GENERIC : null };
}

/** Explicit import of the entries held in this browser. Invalid ones are skipped, never fixed. */
export async function importApplications(input: unknown): Promise<ItemsResult> {
  const supabase = await authed();
  if (!supabase) return { error: NOT_SIGNED_IN };
  if (!Array.isArray(input)) return { error: GENERIC };
  const rows = input
    .slice(0, MAX_IMPORT)
    .map((raw) => validateDraft(raw))
    .flatMap((r) => (r.ok ? [r.value] : []));
  if (rows.length === 0) return { error: null, items: [] };
  const { data, error } = await supabase.from("applications").insert(rows).select(COLUMNS);
  return error ? { error: GENERIC } : { error: null, items: data as Application[] };
}

export type TrackedRefsResult = {
  items: TrackedRef[];
  signedOut?: boolean;
};

/**
 * Lightweight authenticated read for statically rendered routes (`/calendario`, `/empresas/[slug]`).
 * Returns compact `(url, firm, role, stage)` refs so discovery cards can show live tracked stages
 * without making those routes dynamic.
 */
export async function listTrackedRefs(): Promise<TrackedRefsResult> {
  const supabase = await authed();
  if (!supabase) return { items: [], signedOut: true };
  const items = await fetchTrackedRefs(supabase);
  return { items };
}

export type TrackedApplicationsResult = {
  items: TrackedApplicationSummary[];
  signedOut?: boolean;
};

/**
 * Lightweight authenticated read for statically rendered tool routes (`/preparacion/cv/revisar`).
 * Returns compact `(id, firm, role, industry, stage)` rows so candidates can link a CV review to
 * a tracked application without making the route dynamic.
 */
export async function listTrackedApplications(): Promise<TrackedApplicationsResult> {
  const supabase = await authed();
  if (!supabase) return { items: [], signedOut: true };
  const items = await fetchTrackedApplications(supabase);
  return { items };
}
