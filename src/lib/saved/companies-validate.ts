import { getCompany } from "@/lib/companies/data";
import { COMPANY_KIND_MAX, COMPANY_NAME_MAX, type FollowedCompany } from "./companies-types";

export type FollowedDraft = { ref: string; data: FollowedCompany["data"] };
type Checked = { ok: true; value: FollowedDraft } | { ok: false };

/** True when `slug` matches one of the curated companies in `COMPANIES`. */
export function isKnownCompanySlug(value: unknown): value is string {
  return typeof value === "string" && getCompany(value.trim()) !== undefined;
}

/**
 * Validates a followed company draft or database row against `COMPANIES`.
 * Always derives canonical `{ name, kind }` from `COMPANIES` so untrusted client payloads cannot
 * inject arbitrary strings, personal notes, or unknown slugs.
 */
export function validateFollowedCompany(input: unknown): Checked {
  const rawSlug =
    typeof input === "string"
      ? input
      : typeof input === "object" &&
          input !== null &&
          typeof (input as { ref?: unknown }).ref === "string"
        ? (input as { ref: string }).ref
        : "";
  const slug = rawSlug.trim();
  const company = getCompany(slug);
  if (!company) return { ok: false };
  return {
    ok: true,
    value: {
      ref: company.slug,
      data: {
        name: company.name.trim().slice(0, COMPANY_NAME_MAX),
        kind: company.kind.trim().slice(0, COMPANY_KIND_MAX),
      },
    },
  };
}
