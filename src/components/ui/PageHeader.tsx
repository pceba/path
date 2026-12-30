import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "../nav/Breadcrumbs";
import styles from "./page-header.module.css";

/**
 * The one page header, the standard top of every inner page: one title size (`--text-h1`), one lead
 * size and one padding, so nothing jumps between sibling pages (docs/decisions.md 017).
 *
 * Above every title there is one line, always the same height, that says where you are: `trail`
 * (links to the pages above this one) or, on a page with no parent page, `eyebrow`. Never both, and
 * never the words of the title again.
 *
 * Reading order: that line, Newsreader title, lead (about 60ch), actions, then anything in
 * `children`. The optional `aside` sits to the right from 48 rem (art,
 * a photo or one figure); on a phone it is hidden unless `asidePhone="show"`, so the title and
 * the first action stay above the fold.
 */
export function PageHeader({
  title,
  trail,
  eyebrow,
  lead,
  actions,
  aside,
  asidePhone = "hide",
  align = "start",
  titleId,
  children,
}: {
  /** The h1, in one voice: no italics inside. */
  title: ReactNode;
  /** The pages above this one, nearest last ("Preparación", "CV y carta"). */
  trail?: readonly Crumb[];
  /** The section, for a page with no parent page ("Oportunidades"). Ignored with a `trail`. */
  eyebrow?: ReactNode;
  /** One short paragraph (phrasing content only). */
  lead?: ReactNode;
  /** Buttons or links under the lead. */
  actions?: ReactNode;
  /**
   * Right-hand slot from 48 rem: decorative art, a photo or one stat. Give images empty `alt` when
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
    align === "center" ? styles.center : "",
    hasAside ? styles.withAside : "",
    hasAside && asidePhone === "show" ? styles.asidePhone : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <header className={classes}>
      <div className={styles.body}>
        {trail ? (
          <Breadcrumbs items={trail} />
        ) : eyebrow ? (
          <p className={styles.eyebrow}>{eyebrow}</p>
        ) : null}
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
