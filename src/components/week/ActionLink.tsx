import Link from "next/link";
import type { WeekAction } from "@/lib/week/types";
import styles from "./week.module.css";

/** The link of one action: in-site routes stay in the tab, official pages open in a new one. */
export function ActionLink({ action }: { action: Pick<WeekAction, "href" | "cta" | "external"> }) {
  if (action.external) {
    return (
      <a className={styles.link} href={action.href} target="_blank" rel="noopener noreferrer">
        {action.cta}
        <span aria-hidden="true">↗</span>
        <span className={styles.hidden}> (se abre en una pestaña nueva)</span>
      </a>
    );
  }
  return (
    <Link className={styles.link} href={action.href}>
      {action.cta}
      <span aria-hidden="true">→</span>
    </Link>
  );
}
