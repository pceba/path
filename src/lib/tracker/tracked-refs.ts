import { PROGRAMME_LABELS, type Programme } from "@/lib/calendar/types";
import type { TrackedFirm } from "@/lib/companies/tracker";
import type { Posting } from "@/lib/postings/types";
import type { SavedItem } from "@/lib/saved/types";
import { LIMITS, STAGE_SLUGS, type Stage } from "./types";

/**
 * Compact projection of a tracked application (`applications` row or localStorage entry).
 * Contains only the fields needed to match discovery items and display their current stage.
 */
export interface TrackedRef {
  url: string | null;
  firm: string;
  role: string | null;
  stage: Stage;
}

export interface TrackedIndex {
  byUrl: ReadonlyMap<string, Stage>;
  byCalendar: ReadonlyMap<string, Stage>;
  byCompany: ReadonlyMap<string, Stage>;
}

const CALENDAR_SUFFIX = " (calendario)";

export function isCalendarRole(role: string | null | undefined): boolean {
  return Boolean(role?.endsWith(CALENDAR_SUFFIX));
}

function normalizeUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed || trimmed.length > LIMITS.url) return null;
  return trimmed;
}

function calendarKey(firm: string, role: string): string {
  return `${firm.trim().slice(0, LIMITS.firm)}\0${role.trim().slice(0, LIMITS.role)}`;
}

function companyKey(firm: string): string {
  return firm.trim().slice(0, LIMITS.firm);
}

/** Keep only rows with valid firm and stage; coerce optional strings to null when empty. */
export function sanitizeTrackedRefs(rows: unknown): TrackedRef[] {
  if (!Array.isArray(rows)) return [];
  const out: TrackedRef[] = [];
  for (const raw of rows) {
    if (typeof raw !== "object" || raw === null) continue;
    const r = raw as Record<string, unknown>;
    const firm = typeof r.firm === "string" ? r.firm.trim() : "";
    if (!firm) continue;
    if (typeof r.stage !== "string" || !STAGE_SLUGS.includes(r.stage as Stage)) continue;
    const role = typeof r.role === "string" && r.role.trim() ? r.role.trim() : null;
    const url = typeof r.url === "string" && r.url.trim() ? r.url.trim() : null;
    out.push({
      firm: firm.slice(0, LIMITS.firm),
      role: role ? role.slice(0, LIMITS.role) : null,
      url: url && url.length <= LIMITS.url ? url : null,
      stage: r.stage as Stage,
    });
  }
  return out;
}

/**
 * Builds lookup maps matching `addPostingApplication` deduplication rules:
 * - Postings and saved items match by `url`.
 * - Calendar programmes match by `firm` and `role` ending in ` (calendario)`.
 * - Company profiles match by `firm` with `role === null` or by matching careers `url`.
 *
 * When multiple entries share a key, the first entry wins (callers pass newest-first rows).
 */
export function buildTrackedIndex(refs: readonly TrackedRef[]): TrackedIndex {
  const byUrl = new Map<string, Stage>();
  const byCalendar = new Map<string, Stage>();
  const byCompany = new Map<string, Stage>();

  for (const ref of refs) {
    const url = normalizeUrl(ref.url);
    if (url && !byUrl.has(url)) {
      byUrl.set(url, ref.stage);
    }
    if (ref.role && isCalendarRole(ref.role)) {
      const key = calendarKey(ref.firm, ref.role);
      if (!byCalendar.has(key)) {
        byCalendar.set(key, ref.stage);
      }
    } else if (ref.role === null) {
      const key = companyKey(ref.firm);
      if (key && !byCompany.has(key)) {
        byCompany.set(key, ref.stage);
      }
    }
  }

  return { byUrl, byCalendar, byCompany };
}

export const EMPTY_TRACKED_INDEX: TrackedIndex = {
  byUrl: new Map(),
  byCalendar: new Map(),
  byCompany: new Map(),
};

/** Returns the tracked stage for a posting or saved item matched by its URL. */
export function getPostingStage(
  index: TrackedIndex,
  url: string | null | undefined,
): Stage | undefined {
  const normalized = normalizeUrl(url);
  return normalized ? index.byUrl.get(normalized) : undefined;
}

/** Returns the tracked stage for a calendar programme matched by firm and `(calendario)` role. */
export function getProgrammeStage(
  index: TrackedIndex,
  programme: Pick<Programme, "firm" | "programme">,
): Stage | undefined {
  const role = `${PROGRAMME_LABELS[programme.programme]}${CALENDAR_SUFFIX}`;
  return index.byCalendar.get(calendarKey(programme.firm, role));
}

/** Returns the tracked stage for a company profile matched by firm (`role === null`) or careers URL. */
export function getCompanyStage(
  index: TrackedIndex,
  firm: Pick<TrackedFirm, "name" | "careers">,
): Stage | undefined {
  const byFirm = index.byCompany.get(companyKey(firm.name));
  if (byFirm) return byFirm;
  const careers = normalizeUrl(firm.careers);
  return careers ? index.byUrl.get(careers) : undefined;
}

export function postingToTrackedRef(
  p: Pick<Posting, "company" | "title" | "source_url">,
  stage: Stage = "interes",
): TrackedRef {
  return {
    firm: p.company.trim().slice(0, LIMITS.firm),
    role: p.title.trim().slice(0, LIMITS.role) || null,
    url: normalizeUrl(p.source_url),
    stage,
  };
}

export function savedItemToTrackedRef(
  item: Pick<SavedItem, "ref" | "data">,
  stage: Stage = "interes",
): TrackedRef {
  return {
    firm: (item.data.company || item.data.title).trim().slice(0, LIMITS.firm),
    role: item.data.title.trim().slice(0, LIMITS.role) || null,
    url: item.ref.startsWith("https://") ? normalizeUrl(item.ref) : null,
    stage,
  };
}

export function programmeToTrackedRef(
  p: Pick<Programme, "firm" | "programme" | "source_url">,
  stage: Stage = "interes",
): TrackedRef {
  return {
    firm: p.firm.trim().slice(0, LIMITS.firm),
    role: `${PROGRAMME_LABELS[p.programme]}${CALENDAR_SUFFIX}`.slice(0, LIMITS.role),
    url: normalizeUrl(p.source_url),
    stage,
  };
}

export function companyToTrackedRef(
  firm: Pick<TrackedFirm, "name" | "careers">,
  stage: Stage = "interes",
): TrackedRef {
  return {
    firm: firm.name.trim().slice(0, LIMITS.firm),
    role: null,
    url: normalizeUrl(firm.careers),
    stage,
  };
}
