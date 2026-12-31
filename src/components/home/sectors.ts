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
