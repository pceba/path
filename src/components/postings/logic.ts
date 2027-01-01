/** Pure helpers for the postings browser: no React, so they are unit-tested directly. */
import { toUiIndustry } from "@/lib/alerts/industries";
import { LIMITS } from "@/lib/alerts/validate";
import { newId } from "@/lib/tracker/store";
import { INDUSTRY_SLUGS, type Application } from "@/lib/tracker/types";
import {
  CITIES,
  LEVELS,
  SOURCES,
  type Filters,
  type Industry,
  type Posting,
} from "@/lib/postings/types";

export type SortMode = "recientes" | "encaje";

/** Card density of the list. Remembered per browser; anything unknown falls back to comfortable. */
export type Density = "comfortable" | "compact";
export const DENSITY_KEY = "path.ofertas.density.v1";
export const parseDensity = (v: unknown): Density => (v === "compact" ? "compact" : "comfortable");

const DAY = 86_400_000;
const NEW_DAYS = 3;

/** "Nueva" = first seen by us less than 3 days ago. */
export function isNew(p: Pick<Posting, "first_seen_at">, now: number = Date.now()): boolean {
  const t = Date.parse(p.first_seen_at);
  return Number.isFinite(t) && now - t < NEW_DAYS * DAY && now - t >= -DAY;
}

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Every word of the query must appear in company, title or location (accent-insensitive). */
export function searchPostings(postings: Posting[], query: string): Posting[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return postings;
  return postings.filter((p) => {
    const hay = fold(`${p.company} ${p.title} ${p.location ?? ""}`);
    return words.every((w) => hay.includes(w));
  });
}

/** Reorder by a ranking (`index` into `postings`); postings the ranking misses keep their order. */
export function orderByRanking(postings: Posting[], ranking: { index: number }[]): Posting[] {
  const seen = new Set<number>();
  const out: Posting[] = [];
  for (const { index } of ranking) {
    const p = postings[index];
    if (p && !seen.has(index)) {
      seen.add(index);
      out.push(p);
    }
  }
  postings.forEach((p, i) => {
    if (!seen.has(i)) out.push(p);
  });
  return out;
}

/** Keeps postings matching any of the given engine industries; empty list leaves postings unchanged. */
export function filterByIndustries(
  postings: Posting[],
  industries: readonly Industry[],
): Posting[] {
  if (industries.length === 0) return postings;
  const allowed = new Set(industries);
  return postings.filter((p) => allowed.has(p.industry));
}

/** Query string for the page URL; empty values are left out so `/ofertas` stays clean. */
export function buildHref(
  state: Filters & { q?: string; sort?: SortMode; saved?: boolean; mySectors?: boolean },
  base = "/ofertas",
): string {
  const q = new URLSearchParams();
  if (state.industry) q.set("industria", state.industry);
  else if (state.mySectors) q.set("mis_sectores", "1");
  if (state.level) q.set("nivel", state.level);
  if (state.city) q.set("ciudad", state.city);
  if (state.remote) q.set("remoto", "1");
  if (state.saved) q.set("guardadas", "1");
  if (state.q?.trim()) q.set("q", state.q.trim());
  if (state.sort === "encaje") q.set("orden", "encaje");
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}

/**
 * Builds the `/alertas` link carrying active `/ofertas` search filters so students can turn
 * their current search into a weekly email alert. Returns `base` cleanly when no filters apply.
 */
export function buildAlertsHref(state: Filters & { q?: string }, base = "/alertas"): string {
  const params = new URLSearchParams();
  const industry = state.industry ? toUiIndustry(state.industry) : null;
  const city = state.city && CITIES.some((c) => c.value === state.city) ? state.city : null;
  const trimmedQ = state.q?.trim() ?? "";
  const levelLabel = state.level && Object.hasOwn(LEVELS, state.level) ? LEVELS[state.level] : "";
  const rawRole = trimmedQ || levelLabel;
  const role = rawRole ? rawRole.slice(0, LIMITS.item).trim() : "";

  if (!industry && !city && !state.remote && !role) {
    return base;
  }

  params.set("origen", "ofertas");
  if (industry) params.set("industria", industry);
  if (city) params.set("ciudad", city);
  if (state.remote) params.set("remoto", "1");
  if (role) params.set("puesto", role);
  return `${base}?${params.toString()}`;
}

/** A tracker entry for a posting, in the stage "Me interesa". */
export function postingToApplication(p: Posting, now: Date = new Date()): Application {
  const iso = now.toISOString();
  return {
    id: newId(),
    firm: p.company.slice(0, 120),
    industry: INDUSTRY_SLUGS.includes(p.industry) ? p.industry : null,
    role: p.title.slice(0, 120),
    stage: "interes",
    applied_on: null,
    next_step: null,
    next_step_on: null,
    checklist: [],
    url: p.source_url.length <= 500 ? p.source_url : null,
    notes: null,
    contact_name: null,
    contact_role: null,
    contact_url_or_email: null,
    created_at: iso,
    updated_at: iso,
  };
}

/** True for postings published on the employer's own board (not an aggregator). */
export const isCompanyBoard = (p: Pick<Posting, "source">) => !(p.source in SOURCES);
