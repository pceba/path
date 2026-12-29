import { consultoria } from "./consultoria";
import { derecho } from "./derecho";
import { banca, capital } from "./finanzas";
import { datos, ia, startups } from "./tecnologia";
import type { Company } from "./types";

export * from "./types";

/** Review data for every profile (AGENTS.md rule 8). */
export const COMPANIES_META = {
  reviewer: "pendiente",
  reviewed_at: "2026-12-29",
  next_review: "2027-06-29",
} as const;

/** Every profile, grouped by industry in the catalogue's order. */
export const COMPANIES: readonly Company[] = [
  ...consultoria,
  ...ia,
  ...datos,
  ...capital,
  ...banca,
  ...derecho,
  ...startups,
];
