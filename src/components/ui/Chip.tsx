import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./chip.module.css";

/**
 * Pill toggle for filters. A `<button aria-pressed>` by default; with `href` it is a link carrying
 * `aria-current`, so server-rendered filters keep working without JavaScript.
 * Not for navigation tabs (use `Tabs`) or for choosing one of a few modes (use `Segmented`).
 */
export function Chip({
  children,
  pressed = false,
  count,
  href,
  onClick,
  disabled,
  scroll,
}: {
  children: ReactNode;
  pressed?: boolean;
  /** Optional count shown after the label (results, saved items). */
  count?: number;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
  /** Link chips only: pass `false` to keep the scroll position when the URL changes. */
  scroll?: boolean;
}) {
  const cls = `${styles.chip} ${pressed ? styles.on : ""}`;
  const content = (
    <>
      {children}
      {count === undefined ? null : <span className={styles.count}>{count}</span>}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls} aria-current={pressed ? "true" : undefined} scroll={scroll}>
        {content}
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={cls}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      {content}
    </button>
  );
}
