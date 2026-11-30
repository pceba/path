import { ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { industryHref, type Industry } from "../../../content/catalog";
import type { IndustryNote } from "../home/industries/notes";
import { CoverArt } from "./CoverArt";
import styles from "./industry-card.module.css";

/** Small fact for the card: only what the catalogue itself can count, never an outside number. */
export function industryFact(i: Industry): string {
  const pages = i.sections.length + i.segments.length;
  return i.status === "live" ? `${pages} páginas con fuentes` : "En preparación";
}

/**
 * Industry card: a photo (when the home has one for this guide) or the cover art, a small fact,
 * the name and the one-line description. `details` adds who hires and when (the home), `note` a
 * line under the description (the map). The whole card is the link (one tab stop).
 */
export function IndustryCard({
  industry,
  note,
  details,
  sizes = "(min-width: 64rem) 30rem, (min-width: 40rem) 45vw, 100vw",
}: {
  industry: Industry;
  note?: string;
  details?: IndustryNote;
  /** `sizes` for the photo, so the browser picks the right width. */
  sizes?: string;
}) {
  const photo = details?.photo;
  return (
    <Link href={industryHref(industry.slug)} className={styles.card}>
      <ViewTransition name={`industry-${industry.slug}`} share="morph" default="none">
        <span className={styles.art} data-photo={photo ? true : undefined}>
          {photo ? (
            <Image
              src={photo.src}
              alt={photo.alt}
              sizes={sizes}
              placeholder="blur"
              className={styles.photo}
            />
          ) : (
            <CoverArt slug={industry.slug} size="card" className={styles.svg} />
          )}
        </span>
      </ViewTransition>
      <span className={styles.body}>
        <span className={styles.fact} data-live={industry.status === "live" || undefined}>
          {industryFact(industry)}
        </span>
        <span className={styles.name}>{industry.title}</span>
        <span className={styles.line}>{industry.line}</span>
        {details ? (
          <dl className={styles.details}>
            <div>
              <dt>Quién contrata</dt>
              <dd>{details.who}</dd>
            </div>
            <div>
              <dt>Cuándo</dt>
              <dd>{details.when}</dd>
            </div>
          </dl>
        ) : null}
        {note ? <span className={styles.note}>{note}</span> : null}
        <span className={styles.go} aria-hidden="true">
          →
        </span>
      </span>
    </Link>
  );
}
