import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ROUTES } from "./site-data";
import { Wordmark } from "./Wordmark";
import styles from "./shell.module.css";

const NAV_LINKS = [
  { href: ROUTES.industries, label: "Industrias" },
  { href: ROUTES.prep, label: "Preparación" },
  { href: ROUTES.offers, label: "Ofertas" },
  { href: ROUTES.community, label: "Comunidad" },
] as const;

const FOOTER_LINKS = [
  { href: ROUTES.home, label: "Inicio" },
  { href: ROUTES.privacy, label: "Privacidad" },
  { href: ROUTES.terms, label: "Términos de uso" },
  { href: ROUTES.legalNotice, label: "Aviso legal" },
  { href: ROUTES.accessibility, label: "Accesibilidad" },
] as const;

const BAR_STYLE: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "var(--space-2) var(--space-4)",
  maxWidth: "var(--page-max)",
  minHeight: "var(--header-h)",
  marginInline: "auto",
  padding: "var(--space-2) var(--gutter)",
};

const LIST_STYLE: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  gap: "var(--space-1) var(--space-4)",
  margin: 0,
  padding: 0,
  listStyle: "none",
};

const BRAND_STYLE: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: "var(--tap)",
  textDecoration: "none",
  borderRadius: "var(--radius-sm)",
};

const LINK_STYLE: CSSProperties = {
  ...BRAND_STYLE,
  color: "var(--color-text-muted)",
  fontSize: "var(--text-sm)",
  fontWeight: 500,
};

/**
 * Stateless, fault-isolated page frame for error boundaries.
 * Keeps brand, landmarks, and compact navigation without mounting interactive Shell chrome.
 */
export function ErrorShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#contenido" className={styles.skip}>
        Saltar al contenido
      </a>
      <header style={{ borderBlockEnd: "1px solid var(--color-border)" }}>
        <div style={BAR_STYLE}>
          <Link href={ROUTES.home} style={BRAND_STYLE} aria-label="Path, inicio">
            <Wordmark />
          </Link>
          <nav aria-label="Navegación principal">
            <ul style={LIST_STYLE}>
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} style={LINK_STYLE} className={styles.errorLink}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="contenido" tabIndex={-1} className={styles.main}>
        {children}
      </main>
      <footer
        style={{
          marginBlockStart: "var(--space-section)",
          borderBlockStart: "1px solid var(--color-border)",
        }}
      >
        <div style={BAR_STYLE}>
          <nav aria-label="Pie de página">
            <ul style={LIST_STYLE}>
              {FOOTER_LINKS.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} style={LINK_STYLE} className={styles.errorLink}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </footer>
    </>
  );
}
