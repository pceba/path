import Link from "next/link";
import type { ReactNode, Ref } from "react";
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
  ariaLabel,
  ref,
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
  /** Accessible name when the visible text is not enough ("Guardar: título"). */
  ariaLabel?: string;
  ref?: Ref<HTMLButtonElement>;
}) {
  const cls = `${styles.chip} ${pressed ? styles.on : ""}`;
  const content = (
    <>
      {children}
      {count === undefined ? null : <span className={styles.count}>{count}</span>}
    </>
  );
  if (href) {
    if (onClick) {
      return (
        <a
          href={href}
          className={cls}
          aria-current={pressed ? "true" : undefined}
          aria-label={ariaLabel}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            onClick();
          }}
        >
          {content}
        </a>
      );
    }
    return (
      <Link
        href={href}
        className={cls}
        aria-current={pressed ? "true" : undefined}
        aria-label={ariaLabel}
        scroll={scroll}
      >
        {content}
      </Link>
    );
  }
  return (
    <button
      ref={ref}
      type="button"
      className={cls}
      aria-pressed={pressed}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
    >
      {content}
    </button>
  );
}
