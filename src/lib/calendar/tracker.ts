import {
  addApplicationToTracker,
  safeTrackerUrl,
  type AddToTrackerResult,
} from "@/lib/tracker/add";
import { newId } from "@/lib/tracker/store";
import { INDUSTRY_SLUGS, LIMITS, type Application } from "@/lib/tracker/types";
import { getIndustryMeta } from "../../../content/catalog-meta";
import { PROGRAMME_LABELS, type Programme } from "./types";

/** Builds a tracker entry for a calendar programme in stage `interes` that passes `validateDraft`. */
export function programmeToApplication(p: Programme, now: Date = new Date()): Application {
  const iso = now.toISOString();
  const rustIndustry = getIndustryMeta(p.industry)?.rust ?? null;
  const role = `${PROGRAMME_LABELS[p.programme]} (calendario)`.slice(0, LIMITS.role);
  return {
    id: newId(),
    firm: p.firm.trim().slice(0, LIMITS.firm),
    industry: rustIndustry && INDUSTRY_SLUGS.includes(rustIndustry) ? rustIndustry : null,
    role,
    stage: "interes",
    applied_on: null,
    next_step: p.closes ? "Presentar la solicitud" : null,
    next_step_on: p.closes,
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
 * Adds a calendar programme to the user's tracker (Supabase when signed in, browser-local otherwise).
 * `signedIn` is omitted by default so `/calendario` stays statically rendered and checks the cookie client-side.
 */
export function addProgrammeToTracker(
  p: Programme,
  signedIn?: boolean,
): Promise<AddToTrackerResult> {
  const app = programmeToApplication(p);
  return addApplicationToTracker(app, {
    signedIn,
    isLocalDuplicate: (a) => a.firm === app.firm && a.role === app.role,
  });
}
