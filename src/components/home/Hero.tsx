import { ButtonLink, ROUTES } from "@/components/ui";
import { INDUSTRIES } from "../../../content/catalog";
import { HeroHeadline } from "./HeroHeadline";
import { HeroShowcase } from "./HeroShowcase";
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

/** Rotation opens with these; every other catalog industry follows, in catalog order. */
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

/** Verifiable value proposition for ambitious university students in Spain. */
export const HERO_LEAD =
  "Guías con fuentes verificadas en España, rangos salariales citados, procesos reales y herramientas gratuitas que corren en tu navegador.";

const TRUST_ITEMS: readonly string[] = [
  "Gratis",
  "Sin cuenta para empezar",
  "Tu CV nunca sale del navegador",
  "Fuentes citadas con fecha",
];

/**
 * Home hero (v9, product showcase pass): headline, verifiable value proposition, dual CTA and
 * trust micro-bar on the left; interactive cited-data industry showcase on the right (stacked
 * below the CTAs under 64 rem). Server component with two minimal client islands.
 */
export function Hero({ titleId = "titular" }: { titleId?: string }) {
  return (
    <section className={styles.hero} aria-labelledby={titleId}>
      <div className={styles.text}>
        <p className={styles.kicker}>
          <span className={styles.kickerDot} aria-hidden="true" />
          España, datos con fuente y fecha
        </p>

        <HeroHeadline words={HERO_WORDS} titleId={titleId}>
          <p className={styles.lead}>{HERO_LEAD}</p>
        </HeroHeadline>

        <div className={styles.actions}>
          <ButtonLink href={ROUTES.fit} size="lg" variant="primary" arrow>
            Analizar mi CV en el navegador
          </ButtonLink>
          <ButtonLink href={ROUTES.industries} size="lg" variant="secondary">
            Explorar guías
          </ButtonLink>
        </div>

        <ul className={styles.trust} aria-label="Garantías de Path">
          {TRUST_ITEMS.map((item) => (
            <li key={item} className={styles.trustItem}>
              <svg
                className={styles.trustIcon}
                viewBox="0 0 16 16"
                width="14"
                height="14"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M3.25 8.5 6.25 11.5 12.75 4.75"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.showcase}>
        <HeroShowcase />
      </div>
    </section>
  );
}
