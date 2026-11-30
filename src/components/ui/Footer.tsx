import Link from "next/link";
import { INDUSTRIES, industryHref } from "../../../content/catalog";
import { RouteDivider } from "./RouteDivider";
import { FOOTER_GROUPS, REPO_URL, ROUTES } from "./site-data";
import { Wordmark } from "./Wordmark";
import styles from "./footer.module.css";

/** Link columns: the six industries (from the catalog) first, then the fixed groups. */
const COLUMNS = [
  {
    title: "Industrias",
    links: INDUSTRIES.map((i) => ({ href: industryHref(i.slug), label: i.title })),
  },
  ...FOOTER_GROUPS,
];

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.route}>
        <RouteDivider space="none" />
      </div>
      <div className={styles.inner}>
        <div className={styles.lead}>
          <Link href={ROUTES.home} className={styles.brand} aria-label="Path, inicio">
            <Wordmark />
          </Link>
          <p className={styles.motto}>
            Guía abierta y gratuita para empezar tu carrera en España. Con fuentes y sin rastreo.
          </p>
          <section className={styles.who} aria-labelledby="footer-who">
            <h2 id="footer-who" className={styles.whoTitle}>
              Quién hay detrás
            </h2>
            <p className={styles.whoText}>
              Path es código abierto y lo hace una sola persona desde España, sin anuncios ni
              rastreo. Si ves un error o falta algo, cuéntalo en{" "}
              <a href={REPO_URL} rel="noopener noreferrer">
                el repositorio de GitHub
              </a>
              .
            </p>
          </section>
        </div>

        <nav aria-label="Pie de página" className={styles.groups}>
          {COLUMNS.map((g) => (
            <div key={g.title} className={styles.group}>
              <h2 className={styles.groupTitle}>{g.title}</h2>
              <ul className={styles.list}>
                {g.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className={styles.link}>
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <p className={styles.base}>
          Código MIT y contenidos CC BY-SA 4.0.{" "}
          <a href={REPO_URL} rel="noopener noreferrer">
            Código en GitHub
          </a>
        </p>
      </div>
    </footer>
  );
}
