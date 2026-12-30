import { ViewTransition, type ReactNode } from "react";
import Image, { type StaticImageData } from "next/image";
import type { IndustrySlug } from "../../../content/catalog";
import { INDUSTRY_NOTES } from "../home/industries/notes";
import { CoverArt } from "../marketing/CoverArt";
import type { Crumb } from "../nav/Breadcrumbs";
import { PageHeader } from "../ui/PageHeader";
import { ChapterHeader } from "./ChapterHeader";
import styles from "./guide.module.css";

/**
 * Header of a guide page.
 * - `hub` (default): the PageHeader beside the industry's photo (or cover art), cropped
 *   and faded into the paper. Decorative (`alt=""`): the title already names the industry.
 * - `section`: `ChapterHeader` with the photo of its kind of chapter, or the industry's.
 */
export function GuideHero({
  slug,
  trail,
  eyebrow,
  title,
  titleId,
  lead,
  facts,
  actions,
  variant = "hub",
  photo: chapterPhoto,
}: {
  slug: IndustrySlug;
  /** `hub`: the pages above it. */
  trail?: readonly Crumb[];
  /** `section`: which chapter this is ("Consultoría, sección 7 de 10"). */
  eyebrow?: ReactNode;
  title: string;
  titleId?: string;
  lead: string;
  /** Short facts shown as a quiet row ("7 min de lectura"). */
  facts?: ReactNode[];
  actions?: ReactNode;
  variant?: "hub" | "section";
  /** Photo of a `section`; without one, the industry's. */
  photo?: StaticImageData;
}) {
  const { photo } = INDUSTRY_NOTES[slug];
  if (variant === "section") {
    return (
      <ChapterHeader
        eyebrow={eyebrow}
        title={title}
        titleId={titleId}
        lead={lead}
        facts={facts}
        actions={actions}
        photo={chapterPhoto ?? photo?.src}
        art={(className) => <CoverArt slug={slug} size="hero" className={className} />}
      />
    );
  }

  return (
    <div className={styles.hero}>
      <PageHeader trail={trail} title={title} titleId={titleId} lead={lead} actions={actions}>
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
