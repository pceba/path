import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import styles from "./callout.module.css";

const LABELS = { info: "Nota", warning: "Ojo", danger: "Importante", success: "Consejo" } as const;

/**
 * Boxed aside inside a guide. `variant="panel"` (default) is the standard box; `"inline"` drops the
 * box for a short note that sits in a list or next to a figure.
 */
export function Callout({
  tone = "info",
  variant = "panel",
  title,
  children,
}: {
  tone?: keyof typeof LABELS;
  variant?: "panel" | "inline";
  title?: string;
  children: ReactNode;
}) {
  return (
    <aside
      className={`${styles.callout} ${styles[tone]} ${variant === "inline" ? styles.inline : ""}`}
    >
      <p className={styles.title}>
        {tone === "warning" || tone === "danger" ? (
          <Icon name={tone} size={20} className={styles.icon} />
        ) : null}
        {title ?? LABELS[tone]}
      </p>
      <div className={styles.body}>{children}</div>
    </aside>
  );
}
