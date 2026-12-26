import { ViewTransition, type ReactNode } from "react";
import Image from "next/image";
import type { IndustrySlug } from "../../../content/catalog";
import { INDUSTRY_NOTES } from "../home/industries/notes";
import { CoverArt } from "../marketing/CoverArt";
import { PageHeader } from "../ui/PageHeader";
import styles from "./guide.module.css";

/**
 * Header of a guide page.
 * - `hub` (default): `page`-size PageHeader beside the industry's photo (or cover art), cropped
 *   and faded into the paper. Decorative (`alt=""`): the title already names the industry.
 * - `section`: compact editorial chapter header with no photo so the reading body starts above the
 *   fold — eyebrow with the route mark, smaller Newsreader h1, lead, and a quiet meta bar.
 */
export function GuideHero({
  slug,
  eyebrow,
  title,
  titleId,
  lead,
  facts,
  actions,
  variant = "hub",
}: {
  slug: IndustrySlug;
  eyebrow: ReactNode;
  title: string;
  titleId?: string;
  lead: string;
  /** Short facts shown as a quiet row ("7 min de lectura"). */
  facts?: ReactNode[];
  actions?: ReactNode;
  variant?: "hub" | "section";
}) {
  if (variant === "section") {
    return (
      <header className={styles.sectionHero}>
        <p className={styles.sectionEyebrow}>{eyebrow}</p>
        <h1 id={titleId} className={styles.sectionTitle}>
          {title}
        </h1>
        <p className={styles.sectionLead}>{lead}</p>
        {facts?.length || actions ? (
          <div className={styles.sectionMeta}>
            {facts?.length ? (
              <ul className={styles.sectionFacts}>
                {facts.map((f, i) => (
                  <li key={i}>{f}</li>
                ))}
              </ul>
            ) : null}
            {actions ? <div className={styles.sectionActions}>{actions}</div> : null}
          </div>
        ) : null}
      </header>
    );
  }

  const { photo } = INDUSTRY_NOTES[slug];
  return (
    <div className={styles.hero} data-variant={variant}>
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
        <div className={styles.heroPhoto}>
          {photo ? (
            <Image
              src={photo.src}
              alt=""
              sizes="(min-width: 64rem) 36rem, (min-width: 40rem) 60vw, 100vw"
              placeholder="blur"
              preload
              className={styles.photo}
            />
          ) : (
            <CoverArt slug={slug} size="hero" className={styles.photo} />
          )}
        </div>
      </ViewTransition>
    </div>
  );
}
