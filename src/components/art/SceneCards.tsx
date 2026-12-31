import Link from "next/link";
import { Tag } from "@/components/ui/Tag";
import { Scene, type SceneKind } from "./Scene";
import styles from "./scene-cards.module.css";

export type SceneCard = {
  href: string;
  title: string;
  text: string;
  scene: SceneKind;
  /** Small label over the title, for example the name of the tool an answer leads to. */
  eyebrow?: string;
  /** Optional muted status label (for example "En construcción" on unbuilt routes). */
  status?: string;
};

/**
 * Overview cards of a section: its illustration, its name and one sentence. The whole card is the
 * link, but only the title is its accessible name, so a screen reader hears a short list. The grid
 * never leaves an orphan: five cards make rows of two and three (see the CSS).
 */
export function SceneCards({
  items,
  headingLevel: Heading = "h3",
}: {
  items: readonly SceneCard[];
  headingLevel?: "h2" | "h3";
}) {
  return (
    <div className={styles.frame}>
      <ul className={styles.grid}>
        {items.map((item) => (
          <li key={item.href} className={styles.card}>
            <Scene kind={item.scene} className={styles.scene} />
            <div className={styles.body}>
              {item.eyebrow ? <p className={styles.eyebrow}>{item.eyebrow}</p> : null}
              <Heading className={styles.title}>
                <Link href={item.href} className={styles.link}>
                  {item.title}
                </Link>
              </Heading>
              <p className={styles.text}>{item.text}</p>
              {item.status ? (
                <div className={styles.status}>
                  <Tag tone="muted" variant="mono">
                    {item.status}
                  </Tag>
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
