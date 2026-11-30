import Link from "next/link";
import { INDUSTRIES } from "../../../../content/catalog";
import { IndustryCard } from "@/components/marketing/IndustryCard";
import { ROUTES } from "@/components/ui";
import { INDUSTRY_NOTES } from "./notes";
import styles from "./industries.module.css";

/**
 * Home section "Industrias": the six guides as equal cards, each with its photo, the one-line
 * description and one short extra line. Guides still in preparation look the same and carry a
 * small "En preparación" label (the card's fact line, from `industryFact`).
 */
export function IndustriesSection() {
  return (
    <section className={styles.section} aria-labelledby="industrias-titulo">
      <header className={styles.head}>
        <h2 id="industrias-titulo" className={styles.title}>
          Una guía detallada por cada industria
        </h2>
        <p className={styles.lead}>
          Escritas a mano y con fuentes: cómo funciona cada industria, quién contrata en España y
          cuándo abre sus procesos.
        </p>
      </header>

      <ul className={styles.grid}>
        {INDUSTRIES.map((i) => {
          const note = INDUSTRY_NOTES[i.slug];
          return (
            <li key={i.slug}>
              <IndustryCard industry={i} photo={note.photo} note={note.extra} />
            </li>
          );
        })}
      </ul>

      <p className={styles.more}>
        <Link href={ROUTES.industries} className={styles.moreLink}>
          Ver el mapa de industrias <span aria-hidden="true">→</span>
        </Link>
      </p>
    </section>
  );
}
