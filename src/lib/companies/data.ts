import {
  COMPANIES,
  COMPANIES_META,
  COMPANY_KINDS,
  type Company,
  type CompanyKind,
} from "../../../content/empresas";
import type { IndustrySlug } from "../../../content/catalog";
import { companyKey, matchCompany, type CompanyRef } from "./match";

export { COMPANIES, COMPANIES_META, COMPANY_KINDS, type Company, type CompanyKind };

export const COMPANIES_HREF = "/empresas";
export const companyHref = (slug: string) => `${COMPANIES_HREF}/${slug}`;

/**
 * Logos that do not come from the firm's own site but from Wikimedia Commons (public domain word
 * marks, `docs/credits.md`). The rest are the logo wall's files (`config/logos.yaml`).
 */
const COMMONS_LOGOS = new Set(["mckinsey", "bcg", "accenture", "bbva", "cliffordchance"]);

export function companyLogo(company: Pick<Company, "logo">): string | null {
  if (!company.logo) return null;
  const folder = COMMONS_LOGOS.has(company.logo) ? "company-logos" : "logos";
  return `/${folder}/${company.logo}.svg`;
}

const BY_SLUG = new Map(COMPANIES.map((c) => [c.slug, c]));
export const getCompany = (slug: string): Company | undefined => BY_SLUG.get(slug);

/** What a client component needs to show a logo and link to the profile. Pass it as a prop. */
export const COMPANY_REFS: readonly CompanyRef[] = COMPANIES.map((c) => ({
  slug: c.slug,
  name: c.name,
  logo: companyLogo(c),
  keys: [...new Set([c.name, ...(c.aliases ?? [])].map(companyKey))],
}));

export function companyByName(name: string): Company | undefined {
  const ref = matchCompany(name, COMPANY_REFS);
  return ref ? getCompany(ref.slug) : undefined;
}

/** Slug of the profile behind a logo file, for the logo wall. */
export function companyByLogo(id: string): Company | undefined {
  return COMPANIES.find((c) => c.logo === id);
}

export function companiesIn(industry: IndustrySlug): Company[] {
  return COMPANIES.filter((c) => c.industries[0] === industry);
}

/** Same kind of firm first, then the same industry; never the firm itself. */
export function similarCompanies(company: Company, limit = 4): Company[] {
  const others = COMPANIES.filter((c) => c.slug !== company.slug);
  const kind = others.filter((c) => c.kind === company.kind);
  const industry = others.filter(
    (c) => c.kind !== company.kind && c.industries.includes(company.industries[0]),
  );
  return [...kind, ...industry].slice(0, limit);
}
