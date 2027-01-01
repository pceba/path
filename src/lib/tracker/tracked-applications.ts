import type { Industry } from "@/lib/generated/Industry";
import { INDUSTRY_SLUGS, LIMITS, STAGE_SLUGS, type Stage } from "./types";

/**
 * Compact projection of a tracked application for client pickers on statically rendered routes
 * such as `/preparacion/cv/revisar`. Never includes notes or offer URLs.
 */
export interface TrackedApplicationSummary {
  id: string;
  firm: string;
  role: string | null;
  industry: Industry | null;
  stage: Stage;
}

const MAX_ID_LEN = 80;

/** Keeps only rows with valid id, firm, and stage; coerces optional role/industry safely. */
export function sanitizeTrackedApplications(rows: unknown): TrackedApplicationSummary[] {
  if (!Array.isArray(rows)) return [];
  const out: TrackedApplicationSummary[] = [];
  const seen = new Set<string>();
  for (const raw of rows) {
    if (typeof raw !== "object" || raw === null) continue;
    const r = raw as Record<string, unknown>;
    const id = typeof r.id === "string" ? r.id.trim().slice(0, MAX_ID_LEN) : "";
    const firm = typeof r.firm === "string" ? r.firm.trim() : "";
    if (!id || !firm || seen.has(id)) continue;
    if (typeof r.stage !== "string" || !STAGE_SLUGS.includes(r.stage as Stage)) continue;
    const role = typeof r.role === "string" && r.role.trim() ? r.role.trim() : null;
    const industry =
      typeof r.industry === "string" && INDUSTRY_SLUGS.includes(r.industry as Industry)
        ? (r.industry as Industry)
        : null;
    seen.add(id);
    out.push({
      id,
      firm: firm.slice(0, LIMITS.firm),
      role: role ? role.slice(0, LIMITS.role) : null,
      industry,
      stage: r.stage as Stage,
    });
  }
  return out;
}
