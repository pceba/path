import type { ReactNode } from "react";
import styles from "./page-header.module.css";

export type PageHeaderSize = "hero" | "page" | "tool";

/**
 * The one page header. `size` decides the h1 step (hero 96, page 68, tool 46 px at 1280, fluid
 * down to 375):
 * - `hero`: `/` and `/industrias` only.
 * - `page`: reading pages: one guide (`preparacion/[guia]`), legal.
 * - `tool`: tools and listings (`/empezar`, `/encaje`, `/candidaturas`, `/ofertas`, `/recursos`,
 *   `/preparacion`, `/calendario`), account pages and 404.
 * Padding is one rule for all sizes, so content does not jump between sibling pages.
 */
export function PageHeader({
  title,
  size = "page",
  eyebrow,
  lead,
  actions,
  align = "start",
  titleId,
  children,
}: {
  /** The h1. May contain `<em>` for the italic accent. */
  title: ReactNode;
  size?: PageHeaderSize;
  /** Mono caps label above the title. */
  eyebrow?: ReactNode;
  /** One short paragraph (phrasing content only). */
  lead?: ReactNode;
  /** Buttons or links under the lead. */
  actions?: ReactNode;
  align?: "start" | "center";
  /** For `aria-labelledby` on a wrapping section. */
  titleId?: string;
  /** Extra content inside the header block (callouts, meta lines). */
  children?: ReactNode;
}) {
  return (
    <header
      className={`${styles.header} ${styles[size]} ${align === "center" ? styles.center : ""}`}
    >
      {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
      <h1 id={titleId} className={styles.title}>
        {title}
      </h1>
      {lead ? <p className={styles.lead}>{lead}</p> : null}
      {actions ? <div className={styles.actions}>{actions}</div> : null}
      {children}
    </header>
  );
}
