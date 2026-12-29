import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import styles from "./library.module.css";

/**
 * One card of a library (preparation guides, resources): an optional photo, a title that is the
 * whole card's link, a short note, and at the foot who and when, with a save action that stays
 * clickable. The title is a real heading (`h2` unless the index sits under its own `h2`), so the
 * page keeps one heading per entry.
 */
export function LibraryEntry({
  photo,
  eyebrow,
  title,
  action,
  meta,
  headingLevel: Heading = "h2",
  children,
}: {
  /** Decorative: the title already says what the entry is. */
  photo?: StaticImageData;
  eyebrow?: ReactNode;
  /** The link (or anchor) inside the heading. */
  title: ReactNode;
  action?: ReactNode;
  meta?: ReactNode;
  /** `h3` when the index is a section of a page that has its own `h2`s. */
  headingLevel?: "h2" | "h3";
  children?: ReactNode;
}) {
  return (
    <article className={styles.entry}>
      {photo ? (
        <Image
          src={photo}
          alt=""
          sizes="(min-width: 64rem) 26rem, (min-width: 40rem) 50vw, 100vw"
          placeholder="blur"
          className={styles.entryPhoto}
        />
      ) : null}
      <div className={styles.entryMain}>
        {eyebrow ? <div className={styles.entryEyebrow}>{eyebrow}</div> : null}
        <Heading className={styles.entryTitle}>{title}</Heading>
        {children ? <p className={styles.entryText}>{children}</p> : null}
      </div>
      {meta || action ? (
        <div className={styles.entryFoot}>
          {meta ? <div className={styles.entryMeta}>{meta}</div> : null}
          {action ? <div className={styles.entryAction}>{action}</div> : null}
        </div>
      ) : null}
    </article>
  );
}
