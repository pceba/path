import Link from "next/link";
import { industryHref, pageHref, type Industry } from "../../../content/catalog";
import { GuideToc } from "../guide/GuideToc";
import type { TocItem } from "../guide/headings";
import { RailChapterStatus, RailProgressBar } from "../guide/RailProgress";
import styles from "./nav.module.css";

/**
 * Where you are inside an industry guide.
 * - Desktop (`rail`): one quiet sticky index beside the article — the industry link, the numbered
 *   chapters, and the current chapter's `##` headings (`GuideToc variant="nested"`) tucked right
 *   underneath it.
 * - Phones (`compact`): one collapsible disclosure ("Cómo funciona, 1 de 10") above the content.
 *   Pure HTML: no JavaScript needed.
 * `variant` defaults to `"both"`, or pass `"rail"` / `"compact"` separately so the compact control
 * can sit inside the reading column below the chapter title on phones.
 */
export function SectionNav({
  industry,
  current,
  toc = [],
  variant = "both",
}: {
  industry: Industry;
  current: string;
  toc?: TocItem[];
  variant?: "both" | "rail" | "compact";
}) {
  const all = [...industry.sections, ...industry.segments];
  const here = all.find((p) => p.slug === current);
  const index = industry.sections.findIndex((s) => s.slug === current);
  const showRail = variant === "both" || variant === "rail";
  const showCompact = variant === "both" || variant === "compact";

  const renderChapters = (nested: boolean) => (
    <>
      <ol className={styles.sectionList}>
        {!nested ? (
          <li>
            <Link
              href={industryHref(industry.slug)}
              aria-current={current === "" ? "page" : undefined}
            >
              <span className={styles.sectionNum} aria-hidden="true">
                00
              </span>
              <span>Resumen</span>
            </Link>
          </li>
        ) : null}
        {industry.sections.map((s, i) => {
          const isCurrent = s.slug === current;
          return (
            <li key={s.slug} className={isCurrent ? styles.sectionItemCurrent : undefined}>
              <Link
                href={pageHref(industry.slug, s.slug)}
                aria-current={isCurrent ? "page" : undefined}
              >
                <span className={styles.sectionNum} aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span>{s.title}</span>
                {nested ? (
                  <RailChapterStatus
                    industrySlug={industry.slug}
                    chapterSlug={s.slug}
                    className={styles.sectionIndicators}
                    checkClassName={styles.sectionReadIcon}
                    bookmarkClassName={styles.sectionBookmarkDot}
                  />
                ) : null}
              </Link>
              {nested && isCurrent && toc.length >= 2 ? (
                <GuideToc items={toc} variant="nested" />
              ) : null}
            </li>
          );
        })}
      </ol>
      {industry.segments.length ? (
        <>
          <p className={styles.sectionGroup}>Segmentos</p>
          <ul className={styles.sectionList}>
            {industry.segments.map((s) => {
              const isCurrent = s.slug === current;
              return (
                <li key={s.slug} className={isCurrent ? styles.sectionItemCurrent : undefined}>
                  <Link
                    href={pageHref(industry.slug, s.slug)}
                    aria-current={isCurrent ? "page" : undefined}
                  >
                    <span className={styles.sectionNum} aria-hidden="true">
                      -
                    </span>
                    <span>{s.title}</span>
                    {nested ? (
                      <RailChapterStatus
                        industrySlug={industry.slug}
                        chapterSlug={s.slug}
                        className={styles.sectionIndicators}
                        checkClassName={styles.sectionReadIcon}
                        bookmarkClassName={styles.sectionBookmarkDot}
                      />
                    ) : null}
                  </Link>
                  {nested && isCurrent && toc.length >= 2 ? (
                    <GuideToc items={toc} variant="nested" />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      ) : null}
    </>
  );

  return (
    <>
      {showRail ? (
        <nav aria-label="En esta guía" className={styles.sectionRail} data-section-rail="">
          <div className={styles.sectionHead}>
            <p className={styles.sectionHome}>
              <Link href={industryHref(industry.slug)}>{industry.title}</Link>
            </p>
            <RailProgressBar
              industrySlug={industry.slug}
              chapterSlugs={industry.sections.map((s) => s.slug)}
              className={styles.railProgress}
              labelClassName={styles.railProgressLabel}
              trackClassName={styles.railProgressTrack}
              fillClassName={styles.railProgressFill}
            />
          </div>
          {renderChapters(true)}
        </nav>
      ) : null}

      {showCompact ? (
        <nav aria-label="En esta guía" className={styles.sectionCompact}>
          <details>
            <summary>
              <span className={styles.compactWhere}>
                {here?.title ?? "Resumen"}
                <span className={styles.compactCount}>
                  {index >= 0
                    ? `, ${index + 1} de ${industry.sections.length}`
                    : here
                      ? ", segmento"
                      : ""}
                </span>
              </span>
              <span className={styles.compactHint}>Secciones</span>
            </summary>
            {renderChapters(false)}
          </details>
        </nav>
      ) : null}
    </>
  );
}
