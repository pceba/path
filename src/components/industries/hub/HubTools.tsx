import Link from "next/link";
import { Icon } from "@/components/icons";
import { navIcon } from "@/components/nav/nav-icons";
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
          <ul className={styles.tools}>
            {group.tools.map((tool) => (
              <li key={tool.label}>
                <Link href={tool.href} className={styles.tool}>
                  <span className={styles.toolIcon}>
                    <Icon name={navIcon(tool.href.split("?")[0]!)} size={18} />
                  </span>
                  <span className={styles.toolBody}>
                    <span className={styles.toolName}>{tool.label}</span>
                    <span className={styles.toolText}>{tool.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
