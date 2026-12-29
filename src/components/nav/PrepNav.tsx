import Link from "next/link";
import { PREP_GUIDES, prepHref } from "../../../content/catalog";
import { GuideToc } from "../guide/GuideToc";
import type { TocItem } from "../guide/headings";
import styles from "./nav.module.css";

/**
 * Desktop index beside a preparation guide: the guides, and the headings of the open one tucked
 * under it. Same look as `SectionNav`, so both kinds of guide are read the same way.
 */
export function PrepNav({ current, toc = [] }: { current: string; toc?: TocItem[] }) {
  return (
    <nav aria-label="Guías de preparación" className={styles.sectionRail} data-section-rail="">
      <div className={styles.sectionHead}>
        <p className={styles.sectionHome}>
          <Link href="/preparacion">Preparación</Link>
        </p>
      </div>
      <ol className={styles.sectionList}>
        {PREP_GUIDES.map((g, i) => {
          const isCurrent = g.slug === current;
          return (
            <li key={g.slug} className={isCurrent ? styles.sectionItemCurrent : undefined}>
              <Link href={prepHref(g.slug)} aria-current={isCurrent ? "page" : undefined}>
                <span className={styles.sectionNum} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>{g.title}</span>
              </Link>
              {isCurrent && toc.length >= 2 ? <GuideToc items={toc} variant="nested" /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
