import { COMPANY_MAX, REF_MAX, TITLE_MAX, type SavedItem } from "./types";

export type SavedDraft = { ref: string; data: SavedItem["data"] };
export type Checked = { ok: true; value: SavedDraft } | { ok: false };

/** Only web links: a saved `ref` ends up in an `href`, so `javascript:` and friends never pass. */
export function isWebLink(value: string): boolean {
  if (value.length === 0 || value.length > REF_MAX) return false;
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Checks what a visitor (or a hand-edited storage entry) sends. Title and company are trimmed
 * and cut to the limits; an unusable link or an empty title rejects the entry, never fixes it.
 */
export function validateSaved(input: unknown): Checked {
  if (typeof input !== "object" || input === null) return { ok: false };
  const r = input as Record<string, unknown>;
  const data =
    typeof r.data === "object" && r.data !== null ? (r.data as Record<string, unknown>) : {};
  const ref = typeof r.ref === "string" ? r.ref.trim() : "";
  const title = typeof data.title === "string" ? data.title.trim().slice(0, TITLE_MAX) : "";
  const company = typeof data.company === "string" ? data.company.trim().slice(0, COMPANY_MAX) : "";
  if (!isWebLink(ref) || title === "") return { ok: false };
  return { ok: true, value: { ref, data: { title, company } } };
}

/** The draft for a posting as the card shows it. */
export function draftFromPosting(p: {
  source_url: string;
  title: string;
  company: string;
}): Checked {
  return validateSaved({ ref: p.source_url, data: { title: p.title, company: p.company } });
}
