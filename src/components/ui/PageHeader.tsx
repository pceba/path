import type { ReactNode } from "react";
import styles from "./page-header.module.css";

export type PageHeaderSize = "hero" | "page" | "tool";

/**
 * The one page header, the standard top of every inner page. `size` decides the h1 step (hero
 * 96, page 68, tool 46 px at 1280, fluid down to 375):
 * - `hero`: `/` and `/industrias` only.
 * - `page`: reading pages: one guide (`preparacion/[guia]`), legal.
 * - `tool`: tools and listings (`/empezar`, `/encaje`, `/candidaturas`, `/ofertas`, `/recursos`,
 *   `/preparacion`, `/calendario`), account pages and 404.
 * Padding is one rule for all sizes, so content does not jump between sibling pages.
 *
 * Reading order: eyebrow (the section, with the route mark), Newsreader title, lead (about 60ch),
 * actions, then anything in `children`. The optional `aside` sits to the right from 64 rem (art,
 * a photo or one figure); on a phone it is hidden unless `asidePhone="show"`, so the title and
 * the first action stay above the fold.
 */
export function PageHeader({
  title,
  size = "page",
  eyebrow,
  lead,
  actions,
  aside,
  asidePhone = "hide",
  align = "start",
  titleId,
  children,
}: {
  /** The h1. May contain `<em>` for the italic accent. */
  title: ReactNode;
  size?: PageHeaderSize;
  /** Small section label above the title ("Herramientas", "Industrias"). */
  eyebrow?: ReactNode;
  /** One short paragraph (phrasing content only). */
  lead?: ReactNode;
  /** Buttons or links under the lead. */
  actions?: ReactNode;
  /**
   * Right-hand slot from 64 rem: decorative art, a photo or one stat. Give images empty `alt` when
   * decorative. Ignored with `align="center"`.
   */
  aside?: ReactNode;
  /** `show` keeps the aside under the text on a phone. Default `hide`. */
  asidePhone?: "hide" | "show";
  align?: "start" | "center";
  /** For `aria-labelledby` on a wrapping section. */
  titleId?: string;
  /** Extra content inside the header block (callouts, meta lines). */
  children?: ReactNode;
}) {
  const hasAside = Boolean(aside) && align !== "center";
  const classes = [
    styles.header,
    styles[size],
    align === "center" ? styles.center : "",
    hasAside ? styles.withAside : "",
    hasAside && asidePhone === "show" ? styles.asidePhone : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <header className={classes}>
      <div className={styles.body}>
        {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
        <h1 id={titleId} className={styles.title}>
          {title}
        </h1>
        {lead ? <p className={styles.lead}>{lead}</p> : null}
        {actions ? <div className={styles.actions}>{actions}</div> : null}
        {children}
      </div>
      {hasAside ? <div className={styles.aside}>{aside}</div> : null}
    </header>
  );
}
