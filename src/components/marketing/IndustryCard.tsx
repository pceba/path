import { ViewTransition, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { industryHref, type Industry } from "../../../content/catalog";
import type { IndustryPhoto } from "../home/industries/notes";
import { CoverArt } from "./CoverArt";
import styles from "./industry-card.module.css";

/**
 * Small fact for the card: only what the catalogue itself can count, never an outside number. The
 * industries share one template, so every card says the same thing.
 */
export function industryFact(i: Industry): string {
  return `${i.sections.length + i.segments.length} capítulos`;
}

/**
 * Industry card on the map: a photo (or the cover art), the name, the one-line description and an
 * optional `note` line, all one link; then a foot with the small fact and what else can be done
 * with the industry (`actions`). Photo above the text, beside it on phones.
 */
export function IndustryCard({
  industry,
  note,
  photo,
  actions,
  sizes = "(min-width: 64rem) 30rem, (min-width: 40rem) 45vw, 30vw",
}: {
  industry: Industry;
  note?: string;
  photo?: IndustryPhoto;
  actions?: ReactNode;
  /** `sizes` for the photo, so the browser picks the right width. */
  sizes?: string;
}) {
  return (
    <article className={styles.card}>
      <Link href={industryHref(industry.slug)} className={styles.link}>
        <ViewTransition name={`industry-${industry.slug}`} share="morph" default="none">
          <span className={styles.art}>
            {photo ? (
              <Image
                src={photo.src}
                alt={photo.alt}
                sizes={sizes}
                placeholder="blur"
                className={styles.photo}
              />
            ) : (
              <CoverArt slug={industry.slug} size="card" className={styles.photo} />
            )}
          </span>
        </ViewTransition>
        <span className={styles.body}>
          <span className={styles.name}>{industry.title}</span>
          <span className={styles.line}>{industry.line}</span>
          {note ? <span className={styles.note}>{note}</span> : null}
        </span>
      </Link>
      <div className={styles.foot}>
        <span className={styles.fact}>{industryFact(industry)}</span>
        {actions}
      </div>
    </article>
  );
}
