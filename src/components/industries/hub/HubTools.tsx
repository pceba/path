import { LinkList } from "@/components/ui/LinkList";
import type { Industry } from "../../../../content/catalog";
import { hubTools } from "./tools";
import styles from "./hub.module.css";

/** Band 4 of an industry hub: the shared tools, each opening already filtered for the industry. */
export function HubTools({ industry }: { industry: Industry }) {
  return (
    <div className={styles.groups}>
      {hubTools(industry).map((group) => (
        <section
          key={group.id}
          aria-labelledby={`herramientas-${group.id}`}
          className={styles.group}
        >
          <h3 id={`herramientas-${group.id}`} className={styles.groupTitle}>
            {group.title}
          </h3>
          <LinkList items={group.tools} />
        </section>
      ))}
    </div>
  );
}
