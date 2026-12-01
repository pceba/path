import { INDUSTRIES } from "../../../content/catalog";
import { HeroHeadline } from "./HeroHeadline";
import { ReliefArt } from "./relief/ReliefArt";
import styles from "./hero.module.css";

/**
 * How an industry reads inside the sentence "Path te ayuda a construir tu carrera en …" when the
 * catalog title lowercased is not enough. Any industry missing here falls back to its title, so a
 * new catalog entry never breaks the hero.
 */
const PHRASE: Readonly<Record<string, string>> = {
  "banca-de-inversion": "banca de inversión",
  "big-law": "derecho de negocios",
};

/** Rotation opens with these (home v7 plan); every other catalog industry follows, in catalog order. */
const ORDER: readonly string[] = [
  "consultoria",
  "banca-de-inversion",
  "big-law",
  "private-equity",
  "data-science",
  "inteligencia-artificial",
];

const phrase = (slug: string, title: string) => PHRASE[slug] ?? title.toLowerCase();

export const HERO_WORDS: readonly string[] = [
  ...ORDER.flatMap((slug) => INDUSTRIES.filter((i) => i.slug === slug)),
  ...INDUSTRIES.filter((i) => !ORDER.includes(i.slug)),
].map((i) => phrase(i.slug, i.title));

/** The purpose of the app, in two sentences (v8 copy from Pablo). */
export const HERO_LEAD =
  "Descubre las industrias más ambiciosas en España y prepárate para triunfar en ellas. Path te ofrece todo lo que necesitas para conseguir una oferta.";

/**
 * Home hero (v8, relief pass): headline and lead on the left, the layered relief on the right
 * with its title above (stacked under the lead below 64 rem). Server component; only the
 * headline is a client island.
 */
export function Hero({ titleId = "titular" }: { titleId?: string }) {
  return (
    <section className={styles.hero} aria-labelledby={titleId}>
      <div className={styles.text}>
        <HeroHeadline words={HERO_WORDS} titleId={titleId}>
          <p className={styles.lead}>{HERO_LEAD}</p>
        </HeroHeadline>
      </div>
      <figure className={styles.figure}>
        <figcaption className={styles.figureTitle}>
          Recorre tu camino <span className={styles.figureAccent}>con Path</span>
        </figcaption>
        <ReliefArt titleId="relieve-titulo" />
      </figure>
    </section>
  );
}
