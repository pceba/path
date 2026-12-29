import type { IndustrySlug } from "../catalog";

/**
 * Company profiles (`/empresas/<slug>`). Rules:
 * - Every fact points at a source: `cite` holds 1-based indexes into the company's own `sources`.
 * - Only what the source says. A programme, an office or a headcount we could not check is left out;
 *   the page says so instead of guessing (`entry` empty means "not verified yet").
 * - Basic facts (year, headquarters, headcount) come from Wikipedia or Wikidata through their public
 *   APIs, or from the firm's own site. Entry routes come only from the firm's own site.
 * - `tips` are Path's suggestions, labelled that way on the page. A tip that rests on something the
 *   firm says is a `Cited` one.
 */
export const COMPANY_KINDS = [
  "Consultoría estratégica",
  "Big Four",
  "Consultoría tecnológica",
  "Banco",
  "Boutique financiera",
  "Despacho español",
  "Despacho internacional",
  "Private equity",
  "Venture capital",
  "Laboratorio de IA",
  "Tecnología",
  "Gran empresa",
  "Investigación pública",
  "Aceleradora",
] as const;
export type CompanyKind = (typeof COMPANY_KINDS)[number];

export type Cited = { text: string; cite: number[] };

export type CompanySource = { title: string; publisher: string; url: string; accessed: string };

export type Company = {
  slug: string;
  name: string;
  /** File name in `public/logos/` or `public/company-logos/` without `.svg`; none shows initials. */
  logo?: string;
  /** Other names the firm has in postings, programmes and the tracker. */
  aliases?: string[];
  kind: CompanyKind;
  /** The first one is where the profile files the firm; the rest also list it. */
  industries: [IndustrySlug, ...IndustrySlug[]];
  /** One plain sentence: what it is. */
  line: string;
  /** Two or three short paragraphs. */
  bio: Cited[];
  founded?: Cited;
  hq?: Cited;
  size?: Cited;
  /** What we know about it in Spain. */
  spain?: Cited[];
  /** Cities with an office confirmed by a source, for the directory's filter. */
  cities?: string[];
  /** Ways in for students and recent graduates. */
  entry?: (Cited & { title: string })[];
  /** What is worth preparing for this firm in particular. */
  tips: (string | Cited)[];
  web: string;
  careers?: string;
  sources: CompanySource[];
};
