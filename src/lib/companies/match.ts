/**
 * Finds the profile behind a firm name written by someone else (a posting, a calendar row, what a
 * person typed in the tracker). Pure and small on purpose: client components import it and get the
 * list of firms as a prop, so the profiles' text never ships in the browser bundle.
 */
export type CompanyRef = {
  slug: string;
  name: string;
  /** Public URL of the logo, or null when the profile shows initials. */
  logo: string | null;
  /** Normalised names this firm goes by (`companyKey`). */
  keys: readonly string[];
};

/** Words that never tell two firms apart: legal forms and country branches. */
const NOISE =
  /\s+(espana|spain|iberia|sl|slu|slp|sa|sau|se|ag|inc|llp|ltd|plc|group|grupo|abogados)$/;

/** Accent-free, lower-case, one space between words, without the trailing legal form or country. */
export function companyKey(name: string): string {
  let key = name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  while (NOISE.test(key)) key = key.replace(NOISE, "");
  return key;
}

/** "Boston Consulting Group (BCG)" is tried whole, without the brackets, and as "BCG". */
function candidates(name: string): string[] {
  const inside = /\(([^)]+)\)/.exec(name)?.[1];
  return [name, name.replace(/\([^)]*\)/g, " "), inside ?? ""].map(companyKey).filter(Boolean);
}

/** The firm with exactly that name or alias; never a guess from a partial match. */
export function matchCompany<T extends Pick<CompanyRef, "keys">>(
  name: string | null | undefined,
  refs: readonly T[],
): T | undefined {
  if (!name) return undefined;
  for (const key of candidates(name)) {
    const hit = refs.find((r) => r.keys.includes(key));
    if (hit) return hit;
  }
  return undefined;
}

/** Two letters for a firm without a logo: "Nazca Capital" gives "NC". */
export function initials(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N} ]+/gu, " ")
    .split(/\s+/)
    .filter((w) => w && !/^(de|del|la|el|y|and|the)$/i.test(w));
  if (words.length === 0) return "?";
  const first = words[0]!;
  return (words.length === 1 ? first.slice(0, 2) : first[0]! + words[1]![0]!).toUpperCase();
}
