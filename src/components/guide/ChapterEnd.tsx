import Link from "next/link";
import { ReviewedBy, SourceList, type Source } from "@/components/ui";
import { industryHref, pageHref, type Link as CatalogLink } from "../../../content/catalog";
import { ErrorReportLink } from "./ErrorReportLink";
import styles from "./chapter-end.module.css";

const MAX_RELATED = 4;

export type ChapterEndProps = {
  industry: { slug: string; title: string };
  currentSlug: string;
  pagePath: string;
  pageTitle: string;
  prev?: CatalogLink;
  next?: CatalogLink;
  relatedLinks: CatalogLink[];
  sources: Source[];
  cited: readonly number[];
  reviewed: { by: string; at: string; next?: string } | null;
};

type PrimaryTarget = {
  href: string;
  eyebrow: string;
  title: string;
  summary?: string;
  isNextChapter: boolean;
};

function resolvePrimary(
  industry: ChapterEndProps["industry"],
  currentSlug: string,
  next?: CatalogLink,
): PrimaryTarget {
  if (next) {
    return {
      href: next.href,
      eyebrow: "Siguiente",
      title: next.title,
      summary: next.summary,
      isNextChapter: true,
    };
  }
  if (currentSlug !== "ejercicio") {
    return {
      href: pageHref(industry.slug, "ejercicio"),
      eyebrow: "Fin de la guía",
      title: `Probar el ejercicio de ${industry.title}`,
      summary: "Pon a prueba lo aprendido con un ejercicio interactivo, sin IA ni cuenta.",
      isNextChapter: false,
    };
  }
  return {
    href: industryHref(industry.slug),
    eyebrow: "Fin de la guía",
    title: `Volver a ${industry.title}`,
    summary: "Repasa el índice completo de la guía y sus herramientas.",
    isNextChapter: false,
  };
}

/**
 * Single unified end-of-chapter for industry guide pages:
 * 1. One primary next-chapter action (or the industry's exercise/hub on the final chapter) plus a
 *    quiet "Anterior" link inside `<nav aria-label="Anterior y siguiente">`.
 * 2. Compact, secondary related links (up to 4).
 * 3. Quiet editorial colophon grouping sources drawer trigger, review stamp and error report.
 */
export function ChapterEnd({
  industry,
  currentSlug,
  pagePath,
  pageTitle,
  prev,
  next,
  relatedLinks,
  sources,
  cited,
  reviewed,
}: ChapterEndProps) {
  const primary = resolvePrimary(industry, currentSlug, next);
  const compactRelated = relatedLinks.slice(0, MAX_RELATED);
  const showHubFallback = !next && currentSlug !== "ejercicio";

  return (
    <div className={styles.root}>
      <nav aria-label="Anterior y siguiente" className={styles.pager}>
        <Link
          href={primary.href}
          rel={primary.isNextChapter ? "next" : undefined}
          className={styles.nextCard}
        >
          <span className={styles.nextBody}>
            <span className={styles.nextEyebrow}>{primary.eyebrow}</span>
            <span className={styles.nextTitle}>{primary.title}</span>
            {primary.summary ? <span className={styles.nextSummary}>{primary.summary}</span> : null}
          </span>
          <span className={styles.nextArrow} aria-hidden="true">
            →
          </span>
        </Link>

        {prev || showHubFallback ? (
          <div className={styles.quietRow}>
            {prev ? (
              <Link href={prev.href} rel="prev" className={styles.quietLink}>
                <span aria-hidden="true">←</span>{" "}
                <span>
                  Anterior: <span className={styles.quietTitle}>{prev.title}</span>
                </span>
              </Link>
            ) : null}
            {showHubFallback ? (
              <Link href={industryHref(industry.slug)} className={styles.quietLink}>
                <span>
                  Índice de <span className={styles.quietTitle}>{industry.title}</span>
                </span>
              </Link>
            ) : null}
          </div>
        ) : null}
      </nav>

      {compactRelated.length > 0 ? (
        <aside aria-label="Relacionado" className={styles.related}>
          <h2 className={styles.sectionHeading}>Relacionado</h2>
          <ul className={styles.relatedList}>
            {compactRelated.map((item) => (
              <li key={item.href} className={styles.relatedItem}>
                <Link href={item.href} className={styles.relatedLink}>
                  <span className={styles.relatedTitle}>{item.title}</span>
                  {item.summary ? <span className={styles.relatedNote}>{item.summary}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      ) : null}

      <div className={styles.colophon}>
        {cited.length > 0 ? (
          <div className={`${styles.colophonSlot} ${styles.colophonSources}`}>
            <SourceList sources={sources} only={cited} />
          </div>
        ) : null}
        {reviewed ? (
          <div className={`${styles.colophonSlot} ${styles.colophonReview}`}>
            <ReviewedBy
              reviewer={reviewed.by}
              reviewedAt={reviewed.at}
              nextReview={reviewed.next}
            />
          </div>
        ) : null}
        <div className={`${styles.colophonSlot} ${styles.colophonReport}`}>
          <ErrorReportLink pagePath={pagePath} pageTitle={pageTitle} />
        </div>
      </div>
    </div>
  );
}
