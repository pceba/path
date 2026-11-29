import type { ReactNode } from "react";
import styles from "./callout.module.css";

const LABELS = { info: "Nota", warning: "Ojo", danger: "Importante", success: "Consejo" } as const;

/** One small glyph per tone, so the tone never relies on colour alone. */
const ICONS: Record<keyof typeof LABELS, ReactNode> = {
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  warning: (
    <>
      <path d="M12 4 3 20h18L12 4Z" />
      <path d="M12 10v4M12 17h.01" />
    </>
  ),
  danger: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5M12 16h.01" />
    </>
  ),
  success: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.5 2.8 2.8L16 9.5" />
    </>
  ),
};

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
        <svg
          className={styles.icon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {ICONS[tone]}
        </svg>
        {title ?? LABELS[tone]}
      </p>
      <div className={styles.body}>{children}</div>
    </aside>
  );
}
