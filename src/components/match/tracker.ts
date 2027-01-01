import {
  addApplicationToTracker,
  safeTrackerUrl,
  type AddToTrackerResult,
} from "@/lib/tracker/add";
import { newId } from "@/lib/tracker/store";
import { INDUSTRY_SLUGS, LIMITS, type Application } from "@/lib/tracker/types";
import type { Posting } from "@/lib/postings/types";

/** Builds a tracker entry for a ranked posting in stage `interes` that passes `validateDraft`. */
export function matchPostingToApplication(p: Posting, now: Date = new Date()): Application {
  const iso = now.toISOString();
  const role = p.title.trim().slice(0, LIMITS.role);
  return {
    id: newId(),
    firm: p.company.trim().slice(0, LIMITS.firm),
    industry: INDUSTRY_SLUGS.includes(p.industry) ? p.industry : null,
    role: role || null,
    stage: "interes",
    applied_on: null,
    next_step: null,
    next_step_on: null,
    checklist: [],
    url: safeTrackerUrl(p.source_url),
    notes: null,
    contact_name: null,
    contact_role: null,
    contact_url_or_email: null,
    created_at: iso,
    updated_at: iso,
  };
}

/**
 * Adds a ranked posting to the user's tracker (Supabase when signed in, browser-local otherwise).
 */
export function addPostingToTracker(p: Posting, signedIn?: boolean): Promise<AddToTrackerResult> {
  const app = matchPostingToApplication(p);
  return addApplicationToTracker(app, {
    signedIn,
    isLocalDuplicate: (a) =>
      app.url ? a.url === app.url : a.firm === app.firm && a.role === app.role,
  });
}
