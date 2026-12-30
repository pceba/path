import { INDUSTRIES, type Industry } from "../../../content/catalog";

/** The home opens with these; every other catalogue industry follows, in catalogue order. */
const ORDER: readonly string[] = [
  "consultoria",
  "banca-de-inversion",
  "big-law",
  "private-equity",
  "data-science",
  "inteligencia-artificial",
];

export const HOME_INDUSTRIES: readonly Industry[] = [
  ...ORDER.flatMap((slug) => INDUSTRIES.filter((i) => i.slug === slug)),
  ...INDUSTRIES.filter((i) => !ORDER.includes(i.slug)),
];

/**
 * How an industry reads inside "Tu carrera en … empieza aquí" when its title in lower case is not
 * enough. An industry missing here falls back to its title, so a new entry never breaks the hero.
 */
const PHRASE: Readonly<Record<string, string>> = {
  "big-law": "derecho de negocios",
};

export const HERO_WORDS: readonly string[] = HOME_INDUSTRIES.map(
  (i) => PHRASE[i.slug] ?? i.title.toLowerCase(),
);
