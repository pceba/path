import Link from "next/link";
import { INDUSTRIES, type IndustrySlug } from "../../../content/catalog";
import { ROUTES } from "@/components/ui";
import { HeroHeadline } from "./HeroHeadline";
import styles from "./hero.module.css";

/**
 * How each catalog industry reads inside the sentence "Path te ayuda a construir tu carrera en …".
 * Typed by slug, so a seventh industry in the catalog fails the build until it gets a phrase here.
 */
const PHRASE: Record<IndustrySlug, string> = {
  consultoria: "consultoría",
  "banca-de-inversion": "banca de inversión",
  "big-law": "derecho de negocios",
  "private-equity": "private equity",
  "data-science": "data science",
  "inteligencia-artificial": "inteligencia artificial",
};

/** Rotation order (home v7 plan); any catalog industry missing from it is appended. */
const ORDER: IndustrySlug[] = [
  "consultoria",
  "banca-de-inversion",
  "big-law",
  "private-equity",
  "data-science",
  "inteligencia-artificial",
];

export const HERO_WORDS: readonly string[] = [
  ...ORDER,
  ...INDUSTRIES.map((i) => i.slug).filter((s) => !ORDER.includes(s)),
].map((s) => PHRASE[s]);

/** The purpose of the app, in two sentences (v8 copy from Pablo). */
export const HERO_LEAD =
  "Descubre las industrias más ambiciosas en España y prepárate para triunfar en ellas. Path te ofrece todo lo que necesitas para conseguir una oferta.";

type Entry = { href: string; title: string; line: string };

export const HERO_ENTRIES: readonly Entry[] = [
  {
    href: ROUTES.industries,
    title: "Industrias",
    line: "Seis guías: cómo funciona cada una, sueldos y quién contrata.",
  },
  {
    href: ROUTES.fit,
    title: "Mi encaje",
    line: "Tu CV frente a ofertas reales, leído en tu navegador.",
  },
  {
    href: ROUTES.prep,
    title: "Procesos de selección",
    line: "Casos, entrevistas y pruebas: qué te piden y cómo prepararlo.",
  },
  {
    href: ROUTES.calendar,
    title: "Eventos cerca de mí",
    line: "Plazos de prácticas y programas, con la web oficial de cada firma.",
  },
];

/**
 * Home hero (v8): left aligned on the wide container, headline and lead on the left, the index
 * list of four entry rows on the right (stacked under the lead below 64 rem). Server component;
 * only the headline is a client island.
 */
export function Hero({ titleId = "titular" }: { titleId?: string }) {
  return (
    <section className={styles.hero} aria-labelledby={titleId}>
      <div className={styles.text}>
        <HeroHeadline words={HERO_WORDS} titleId={titleId}>
          <p className={styles.lead}>{HERO_LEAD}</p>
        </HeroHeadline>
      </div>
      <nav className={styles.entries} aria-label="Por dónde empezar">
        <ul className={styles.index}>
          {HERO_ENTRIES.map((e) => (
            <li key={e.href} className={styles.row}>
              <Link href={e.href} className={styles.rowLink}>
                <span className={styles.rowTitle}>{e.title}</span>
                <span className={styles.rowLine}>{e.line}</span>
                <span className={styles.rowArrow} aria-hidden="true">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
