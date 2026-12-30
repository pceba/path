import { INDUSTRY_META, type IndustrySlug } from "../../../../content/catalog-meta";
import { toUiIndustry } from "@/lib/alerts/industries";

export const MAX_TARGET_INDUSTRIES = 12;

export const CANONICAL_INDUSTRY_SLUGS: ReadonlySet<IndustrySlug> = new Set(
  INDUSTRY_META.map((industry) => industry.slug),
);

export type ProfileFormData = {
  display_name: string | null;
  degree: string | null;
  target_industries: IndustrySlug[];
};

export type ProfileFormResult =
  { ok: true; data: ProfileFormData } | { ok: false; error: "sectores" };

function isCanonicalIndustrySlug(value: string): value is IndustrySlug {
  return CANONICAL_INDUSTRY_SLUGS.has(value as IndustrySlug);
}

/**
 * Maps stored profile industry values (canonical Spanish slugs or legacy English DB slugs)
 * into a set of canonical Spanish UI slugs so form checkboxes pre-check accurately.
 */
export function normalizeSelectedIndustries(values?: readonly string[] | null): Set<IndustrySlug> {
  const selected = new Set<IndustrySlug>();
  for (const value of values ?? []) {
    const uiSlug = toUiIndustry(value);
    if (uiSlug && isCanonicalIndustrySlug(uiSlug)) {
      selected.add(uiSlug);
    }
  }
  return selected;
}

/**
 * Reads and validates account profile fields from a submitted FormData payload.
 * Rejects any non-canonical `target_industries` value instead of silently dropping it.
 */
export function parseProfileForm(formData: FormData): ProfileFormResult {
  const text = (key: string, max: number) => {
    const raw = formData.get(key);
    const v = (typeof raw === "string" ? raw : "").trim().slice(0, max);
    return v === "" ? null : v;
  };

  const targetIndustries: IndustrySlug[] = [];
  for (const entry of formData.getAll("target_industries")) {
    if (typeof entry !== "string" || !isCanonicalIndustrySlug(entry)) {
      return { ok: false, error: "sectores" };
    }
    if (!targetIndustries.includes(entry)) {
      targetIndustries.push(entry);
    }
  }

  return {
    ok: true,
    data: {
      display_name: text("display_name", 80),
      degree: text("degree", 120),
      target_industries: targetIndustries.slice(0, MAX_TARGET_INDUSTRIES),
    },
  };
}
