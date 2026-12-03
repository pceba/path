import Link from "next/link";
import { RouteDivider } from "./RouteDivider";
import { FOOTER_GROUPS, ROUTES, type FooterLink } from "./site-data";
import { Wordmark } from "./Wordmark";
import styles from "./footer.module.css";

/** Entrar and Mi cuenta are both in the HTML; the session attribute on `<html>` hides one. */
const authClass = (l: FooterLink) =>
  l.auth === "in" ? styles.authIn : l.auth === "out" ? styles.authOut : undefined;

/** Four columns of links (Neon §4), all from `FOOTER_GROUPS`. */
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
              Path es una guía gratuita hecha desde España. Cada dato lleva su fuente.
            </p>
          </section>
        </div>

        <nav aria-label="Pie de página" className={styles.groups}>
          {FOOTER_GROUPS.map((g) => (
            <div key={g.title} className={styles.group}>
              <h2 className={styles.groupTitle}>{g.title}</h2>
              <ul className={styles.list}>
                {g.links.map((l) => (
                  <li key={l.href} className={authClass(l)}>
                    {l.external ? (
                      <a href={l.href} className={styles.link} rel="noopener noreferrer">
                        {l.label}
                      </a>
                    ) : (
                      <Link href={l.href} className={styles.link}>
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <p className={styles.base}>Contenidos bajo licencia abierta. Sin publicidad encubierta.</p>
      </div>
    </footer>
  );
}
