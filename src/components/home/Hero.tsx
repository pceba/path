import Link from "next/link";
import { INDUSTRIES, type IndustrySlug } from "../../../content/catalog";
import { Icon, type IconName } from "@/components/icons";
import { ROUTES } from "@/components/ui";
import { HeroHeadline } from "./HeroHeadline";
import styles from "./hero.module.css";

/**
 * How each catalog industry reads inside the sentence "Quiero centrar mi carrera en …". Typed
 * by slug, so a seventh industry in the catalog fails the build until it gets a phrase here.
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

/** The purpose of the app, in one paragraph. Alternatives are in docs/handover/h1-hero.md. */
export const HERO_LEAD =
  "Path te cuenta cómo se entra en seis industrias en España: quién contrata, cuándo y qué te piden. Y te da las herramientas para preparar tu candidatura, gratis y sin rastreo.";

type Tile = { href: string; icon: IconName; title: string; line: string };

export const HERO_TILES: readonly Tile[] = [
  {
    href: ROUTES.industries,
    icon: "type-guide",
    title: "Industrias",
    line: "Seis guías: cómo funciona cada una, sueldos y quién contrata.",
  },
  {
    href: ROUTES.fit,
    icon: "fit",
    title: "Mi encaje",
    line: "Tu CV frente a ofertas reales, leído en tu navegador.",
  },
  {
    href: ROUTES.prep,
    icon: "type-cases",
    title: "Procesos de selección",
    line: "Casos, entrevistas y pruebas: qué te piden y cómo prepararlo.",
  },
  {
    href: ROUTES.calendar,
    icon: "calendar",
    title: "Eventos cerca de mí",
    line: "Plazos de prácticas y programas, con la web oficial de cada firma.",
  },
];

/**
 * Home hero (v7): left aligned on the wide container, headline and lead on the left, four entry
 * tiles on the right (stacked under the lead below 64 rem). Server component; only the headline
 * is a client island.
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
        <ul className={styles.tiles}>
          {HERO_TILES.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className={styles.tile}>
                <span className={styles.tileIcon}>
                  <Icon name={t.icon} size={24} />
                </span>
                <span className={styles.tileTitle}>{t.title}</span>
                <span className={styles.tileLine}>{t.line}</span>
                <span className={styles.tileArrow} aria-hidden="true">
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
