import type { ReactNode } from "react";
import Image, { type StaticImageData } from "next/image";
import styles from "./guide.module.css";

/**
 * Header of a text to read (an industry chapter or a preparation guide): title, lead and a quiet
 * meta bar on their own surface, with a photo at the side (a strip above the title on phones).
 * The photo is decorative: the title already says what the page is about.
 */
export function ChapterHeader({
  eyebrow,
  title,
  titleId,
  lead,
  facts,
  actions,
  photo,
  art,
}: {
  eyebrow: ReactNode;
  title: string;
  titleId?: string;
  lead: string;
  /** Short facts shown as a quiet row ("7 min de lectura"). */
  facts?: ReactNode[];
  actions?: ReactNode;
  photo?: StaticImageData;
  /** Drawn in the photo's place when there is none; gets the class that sizes it. */
  art?: (className: string) => ReactNode;
}) {
  return (
    <header className={styles.sectionHero}>
      {photo ? (
        <Image
          src={photo}
          alt=""
          sizes="(min-width: 48rem) 20rem, 100vw"
          placeholder="blur"
          preload
          className={styles.sectionPhoto}
        />
      ) : (
        art?.(styles.sectionPhoto!)
      )}
      <div className={styles.sectionText}>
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
      </div>
    </header>
  );
}
