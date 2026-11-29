/**
 * The optional local copy of a review (`path.cvreview.v1`). Only the model's feedback is kept:
 * never the CV text, never the key. Every storage access is inside try/catch (private windows
 * and blocked storage throw), and what is read back is validated again.
 */
import { sanitizeReview, type Review } from "./review";

export const SAVED_KEY = "path.cvreview.v1";

export type SavedReview = {
  /** Catalogue slug of the industry the review was written for. */
  industry: string;
  /** ISO timestamp of when the person pressed "Guardar". */
  savedAt: string;
  review: Review;
};

/** Pure: raw localStorage string -> a valid saved review or null. */
export function parseSaved(raw: string | null): SavedReview | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    if (o?.v !== 1 || typeof o.industry !== "string" || typeof o.savedAt !== "string") return null;
    if (!/^[a-z0-9-]{1,40}$/.test(o.industry) || Number.isNaN(Date.parse(o.savedAt))) return null;
    const review = sanitizeReview(o.review);
    return review ? { industry: o.industry, savedAt: o.savedAt, review } : null;
  } catch {
    return null;
  }
}

export function serializeSaved(saved: SavedReview): string {
  return JSON.stringify({ v: 1, ...saved });
}

export function loadSaved(): SavedReview | null {
  try {
    return parseSaved(localStorage.getItem(SAVED_KEY));
  } catch {
    return null;
  }
}

/** Returns false when the browser refuses to store (the review stays on screen either way). */
export function writeSaved(saved: SavedReview): boolean {
  try {
    localStorage.setItem(SAVED_KEY, serializeSaved(saved));
    return true;
  } catch {
    return false;
  }
}

export function clearSaved(): void {
  try {
    localStorage.removeItem(SAVED_KEY);
  } catch {
    /* nothing to clear */
  }
}
