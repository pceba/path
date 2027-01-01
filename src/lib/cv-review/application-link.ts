/**
 * Pure URL and label helpers linking `/candidaturas` applications with `/preparacion/cv/revisar`.
 * Privacy rule: only short identifiers (`candidatura`, `empresa`, `puesto`, `industria`) are ever
 * placed in query parameters: never tracker `notes`, offer URLs, or job descriptions.
 */
import { resolveIndustryMeta } from "../../../content/catalog-meta";
import type { Application } from "@/lib/tracker/types";
import { MAX_FIRM_LABEL, MAX_ROLE_LABEL } from "./saved";

const CV_REVIEW_PATH = "/preparacion/cv/revisar";
const MAX_ID_LEN = 80;

export type CvReviewUrlParams = {
  applicationId: string | null;
  firmLabel: string | null;
  roleLabel: string | null;
  industrySlug: string | null;
};

type LinkableApplication = Pick<Application, "id" | "firm" | "role" | "industry">;

function clampText(value: string | null | undefined, maxLen: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Formats a concise role label for `CvReview` from a tracked application's firm and role,
 * clamped to `MAX_ROLE_LABEL`.
 */
export function formatApplicationRoleLabel(
  firm: string | null | undefined,
  role: string | null | undefined,
): string {
  const cleanFirm = clampText(firm, MAX_FIRM_LABEL);
  const cleanRole = clampText(role, MAX_ROLE_LABEL);
  if (cleanRole && cleanFirm) {
    if (cleanRole.toLowerCase().includes(cleanFirm.toLowerCase())) {
      return cleanRole.slice(0, MAX_ROLE_LABEL);
    }
    return `${cleanRole} en ${cleanFirm}`.slice(0, MAX_ROLE_LABEL);
  }
  if (cleanRole) return cleanRole;
  if (cleanFirm) return cleanFirm.slice(0, MAX_ROLE_LABEL);
  return "";
}

/**
 * Builds the `/preparacion/cv/revisar` URL from a tracked application, mapping Rust industry slugs
 * to Spanish catalogue slugs via `resolveIndustryMeta`.
 */
export function buildCvReviewHref(app: LinkableApplication): string {
  const params = new URLSearchParams();
  const id = clampText(app.id, MAX_ID_LEN);
  const firm = clampText(app.firm, MAX_FIRM_LABEL);
  const role = clampText(app.role, MAX_ROLE_LABEL);
  const industry = app.industry ? resolveIndustryMeta(app.industry)?.slug : undefined;

  if (id) params.set("candidatura", id);
  if (firm) params.set("empresa", firm);
  if (role) params.set("puesto", role);
  if (industry) params.set("industria", industry);

  const qs = params.toString();
  return qs ? `${CV_REVIEW_PATH}?${qs}` : CV_REVIEW_PATH;
}

/** Builds a direct link to reopen a saved CV review linked to `applicationId`. */
export function buildSavedReviewHref(applicationId: string): string {
  const id = clampText(applicationId, MAX_ID_LEN);
  if (!id) return CV_REVIEW_PATH;
  const params = new URLSearchParams({ candidatura: id });
  return `${CV_REVIEW_PATH}?${params.toString()}`;
}

/**
 * Parses and sanitizes `candidatura`, `empresa`, `puesto`, and `industria` from URL search params.
 * Invalid or unknown industry values are ignored; labels are clamped to `MAX_ROLE_LABEL`.
 */
export function parseCvReviewParams(
  searchParams: { get(name: string): string | null },
  allowedIndustrySlugs: ReadonlySet<string>,
): CvReviewUrlParams {
  const applicationId = clampText(searchParams.get("candidatura"), MAX_ID_LEN);
  const firmLabel = clampText(searchParams.get("empresa"), MAX_FIRM_LABEL);
  const rawRole = clampText(searchParams.get("puesto"), MAX_ROLE_LABEL);
  const roleLabel = rawRole
    ? formatApplicationRoleLabel(firmLabel, rawRole)
    : firmLabel
      ? firmLabel.slice(0, MAX_ROLE_LABEL)
      : null;

  const rawIndustry = searchParams.get("industria");
  const mappedIndustry = rawIndustry ? resolveIndustryMeta(rawIndustry)?.slug : undefined;
  const industrySlug =
    mappedIndustry && allowedIndustrySlugs.has(mappedIndustry) ? mappedIndustry : null;

  return {
    applicationId,
    firmLabel,
    roleLabel,
    industrySlug,
  };
}
