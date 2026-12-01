import { ViewTransition, type ReactNode } from "react";
import Image from "next/image";
import type { IndustrySlug } from "../../../content/catalog";
import { INDUSTRY_NOTES } from "../home/industries/notes";
import { CoverArt } from "../marketing/CoverArt";
import { PageHeader } from "../ui/PageHeader";
import styles from "./guide.module.css";

/**
 * Header of a guide page: a `page`-size PageHeader (eyebrow, the page's h1, its lead, facts and
 * actions) beside the industry's photo, cropped and faded into the paper so it never reads as a
 * full-bleed stock image. An industry without a photo yet shows its cover art in the same frame. The photo is decorative (`alt=""`): the title already names the industry.
 * `hub` is the industry's own page (larger photo, loaded first); `section` is a page inside it.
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
              sizes={
                variant === "hub"
                  ? "(min-width: 64rem) 36rem, (min-width: 40rem) 60vw, 100vw"
                  : "(min-width: 64rem) 24rem, (min-width: 40rem) 40vw, 100vw"
              }
              placeholder="blur"
              preload={variant === "hub"}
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
