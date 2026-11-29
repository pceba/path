import { ViewTransition, type ReactNode } from "react";
import type { IndustrySlug } from "../../../content/catalog";
import { CoverArt } from "../marketing/CoverArt";
import { PageHeader } from "../ui/PageHeader";
import styles from "./guide.module.css";

/**
 * Header of a guide page: a `page`-size PageHeader (eyebrow, the page's h1, its lead, facts and actions) beside
 * the industry's cover art. The art is decorative (`aria-hidden` inside CoverArt).
 */
export function GuideHero({
  slug,
  eyebrow,
  title,
  titleId,
  lead,
  facts,
  actions,
}: {
  slug: IndustrySlug;
  eyebrow: ReactNode;
  title: string;
  titleId?: string;
  lead: string;
  /** Short facts shown as a row of mono chips ("7 min de lectura"). */
  facts?: ReactNode[];
  actions?: ReactNode;
}) {
  return (
    <div className={styles.hero}>
      <PageHeader
        size="page"
        eyebrow={eyebrow}
        title={title}
        titleId={titleId}
        lead={lead}
        actions={actions}
      >
        {facts?.length ? (
          <ul className={styles.facts}>
            {facts.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        ) : null}
      </PageHeader>
      <ViewTransition name={`industry-${slug}`} share="morph" default="none">
        <div className={styles.heroArt}>
          <CoverArt slug={slug} />
        </div>
      </ViewTransition>
    </div>
  );
}
