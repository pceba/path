/**
 * The optional local history of reviews (`path.cvreview.v2`, capped at 10 items). Only the model's
 * feedback, sector slug, optional short role label, and timestamp are kept: never the CV text,
 * never the raw job description, never the API key. Every storage access is inside try/catch
 * (private windows and blocked storage throw), and what is read back is validated again.
 */
import { sanitizeReview, type Review } from "./review";

export const SAVED_V1_KEY = "path.cvreview.v1";
export const SAVED_V2_KEY = "path.cvreview.v2";
export const SAVED_REVIEWS_EVENT = "path:cvreviews";
export const MAX_SAVED_REVIEWS = 10;
export const MAX_ROLE_LABEL = 80;
export const MAX_FIRM_LABEL = 80;

const SLUG = /^[a-z0-9-]{1,40}$/;

function notifySavedReviewsChange(): void {
  if (
    typeof window !== "undefined" &&
    typeof window.dispatchEvent === "function" &&
    typeof Event === "function"
  ) {
    window.dispatchEvent(new Event(SAVED_REVIEWS_EVENT));
  }
}

export type SavedReview = {
  /** Stable identifier for selecting or deleting an individual history entry. */
  id: string;
  /** Catalogue slug of the industry the review was written for. */
  industry: string;
  /** Optional short label for the target role (never the full job posting). */
  roleLabel?: string;
  /** Optional ID of the tracked application this review is linked to. */
  applicationId?: string;
  /** Optional short firm name kept alongside `applicationId` for display even if the app is deleted. */
  firmLabel?: string;
  /** ISO timestamp of when the person pressed "Guardar". */
  savedAt: string;
  review: Review;
};

type LegacySavedReview = Omit<SavedReview, "id">;

function sanitizeRoleLabel(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim().slice(0, MAX_ROLE_LABEL);
  return trimmed.length > 0 ? trimmed : undefined;
}

function sanitizeFirmLabel(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim().slice(0, MAX_FIRM_LABEL);
  return trimmed.length > 0 ? trimmed : undefined;
}

function sanitizeId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, 80);
  return trimmed.length > 0 ? trimmed : null;
}

function sanitizeApplicationLink(
  applicationIdValue: unknown,
  firmLabelValue: unknown,
): { applicationId?: string; firmLabel?: string } {
  const applicationId = sanitizeId(applicationIdValue);
  if (!applicationId) return {};
  const firmLabel = sanitizeFirmLabel(firmLabelValue);
  return firmLabel ? { applicationId, firmLabel } : { applicationId };
}

function sanitizeEntry(value: unknown, requireId: boolean): SavedReview | null {
  if (typeof value !== "object" || value === null) return null;
  const o = value as Record<string, unknown>;
  if (typeof o.industry !== "string" || typeof o.savedAt !== "string") return null;
  if (!SLUG.test(o.industry) || Number.isNaN(Date.parse(o.savedAt))) return null;
  const review = sanitizeReview(o.review);
  if (!review) return null;

  const id = sanitizeId(o.id);
  if (requireId && !id) return null;

  const entry: SavedReview = {
    id: id ?? `v1-${o.industry}-${o.savedAt}`,
    industry: o.industry,
    savedAt: o.savedAt,
    review,
  };
  const roleLabel = sanitizeRoleLabel(o.roleLabel);
  if (roleLabel) entry.roleLabel = roleLabel;
  const link = sanitizeApplicationLink(o.applicationId, o.firmLabel);
  if (link.applicationId) entry.applicationId = link.applicationId;
  if (link.firmLabel) entry.firmLabel = link.firmLabel;
  return entry;
}

export function createSavedId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Pure: raw legacy `path.cvreview.v1` string -> a valid saved review or null. */
export function parseSaved(raw: string | null): LegacySavedReview | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    if (o?.v !== 1) return null;
    const entry = sanitizeEntry(o, false);
    if (!entry) return null;
    return { industry: entry.industry, savedAt: entry.savedAt, review: entry.review };
  } catch {
    return null;
  }
}

/** Pure: legacy v1 serializer kept for backwards-compatibility tests. */
export function serializeSaved(saved: LegacySavedReview): string {
  return JSON.stringify({
    v: 1,
    industry: saved.industry,
    savedAt: saved.savedAt,
    review: saved.review,
  });
}

/** Pure: raw `path.cvreview.v2` string -> validated, deduplicated, capped list of saved reviews. */
export function parseSavedList(raw: string | null): SavedReview[] {
  if (!raw) return [];
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    if (o?.v !== 2 || !Array.isArray(o.items)) return [];
    const seen = new Set<string>();
    const items: SavedReview[] = [];
    for (const rawItem of o.items) {
      const entry = sanitizeEntry(rawItem, true);
      if (!entry || seen.has(entry.id)) continue;
      seen.add(entry.id);
      items.push(entry);
      if (items.length >= MAX_SAVED_REVIEWS) break;
    }
    return items;
  } catch {
    return [];
  }
}

/** Pure: serializes a list of saved reviews for `path.cvreview.v2` (capped at 10). */
export function serializeSavedList(items: readonly SavedReview[]): string {
  const clean = items.slice(0, MAX_SAVED_REVIEWS).map((item) => {
    const base: SavedReview = {
      id: item.id,
      industry: item.industry,
      savedAt: item.savedAt,
      review: item.review,
    };
    const roleLabel = sanitizeRoleLabel(item.roleLabel);
    if (roleLabel) base.roleLabel = roleLabel;
    const link = sanitizeApplicationLink(item.applicationId, item.firmLabel);
    if (link.applicationId) base.applicationId = link.applicationId;
    if (link.firmLabel) base.firmLabel = link.firmLabel;
    return base;
  });
  return JSON.stringify({ v: 2, items: clean });
}

/** Pure: prepends a saved review (newest first), deduplicating by id and capping at 10. */
export function addSavedReview(items: readonly SavedReview[], next: SavedReview): SavedReview[] {
  const roleLabel = sanitizeRoleLabel(next.roleLabel);
  const link = sanitizeApplicationLink(next.applicationId, next.firmLabel);
  const entry: SavedReview = {
    id: next.id,
    industry: next.industry,
    savedAt: next.savedAt,
    review: next.review,
    ...(roleLabel ? { roleLabel } : {}),
    ...link,
  };
  return [entry, ...items.filter((item) => item.id !== entry.id)].slice(0, MAX_SAVED_REVIEWS);
}

/** Pure: links or unlinks an existing saved review by id without changing its position. */
export function updateSavedReviewLink(
  items: readonly SavedReview[],
  id: string,
  link: { applicationId: string; firmLabel?: string } | null,
): SavedReview[] {
  const cleanLink = link ? sanitizeApplicationLink(link.applicationId, link.firmLabel) : {};
  return items.map((item) => {
    if (item.id !== id) return item;
    const next: SavedReview = {
      id: item.id,
      industry: item.industry,
      savedAt: item.savedAt,
      review: item.review,
      ...(item.roleLabel ? { roleLabel: item.roleLabel } : {}),
      ...cleanLink,
    };
    return next;
  });
}

/** Pure: removes one saved review by id. */
export function removeSavedReview(items: readonly SavedReview[], id: string): SavedReview[] {
  return items.filter((item) => item.id !== id);
}

/**
 * Pure: migrates storage values from v2/v1 into a single list. Returns `migrated: true` when
 * a legacy `path.cvreview.v1` record was converted because `path.cvreview.v2` was absent or empty.
 */
export function resolveSavedStorage(
  rawV2: string | null,
  rawV1: string | null,
): { items: SavedReview[]; migrated: boolean } {
  const v2Items = parseSavedList(rawV2);
  if (v2Items.length > 0) {
    return { items: v2Items, migrated: false };
  }
  const legacy = parseSaved(rawV1);
  if (!legacy) {
    return { items: [], migrated: false };
  }
  const migratedItem: SavedReview = {
    id: `v1-${legacy.industry}-${legacy.savedAt}`,
    industry: legacy.industry,
    savedAt: legacy.savedAt,
    review: legacy.review,
  };
  return { items: [migratedItem], migrated: true };
}

/**
 * Loads saved reviews from `path.cvreview.v2`, performing an automatic one-way migration from
 * `path.cvreview.v1` if needed.
 */
export function loadSavedReviews(): SavedReview[] {
  try {
    const rawV2 = localStorage.getItem(SAVED_V2_KEY);
    const rawV1 = localStorage.getItem(SAVED_V1_KEY);
    const { items, migrated } = resolveSavedStorage(rawV2, rawV1);
    if (migrated) {
      localStorage.setItem(SAVED_V2_KEY, serializeSavedList(items));
      localStorage.removeItem(SAVED_V1_KEY);
      notifySavedReviewsChange();
    }
    return items;
  } catch {
    return [];
  }
}

/** Returns false when the browser refuses to store (the review stays on screen either way). */
export function writeSavedReviews(items: readonly SavedReview[]): boolean {
  try {
    if (items.length === 0) {
      localStorage.removeItem(SAVED_V2_KEY);
      localStorage.removeItem(SAVED_V1_KEY);
      notifySavedReviewsChange();
      return true;
    }
    localStorage.setItem(SAVED_V2_KEY, serializeSavedList(items));
    localStorage.removeItem(SAVED_V1_KEY);
    notifySavedReviewsChange();
    return true;
  } catch {
    return false;
  }
}

export function clearSavedReviews(): void {
  try {
    localStorage.removeItem(SAVED_V2_KEY);
    localStorage.removeItem(SAVED_V1_KEY);
    notifySavedReviewsChange();
  } catch {
    /* nothing to clear */
  }
}
