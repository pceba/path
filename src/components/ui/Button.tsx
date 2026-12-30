import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import styles from "./button.module.css";

type Variant = "primary" | "accent" | "secondary" | "ghost" | "danger" | "support";
type Size = "md" | "lg";

const cls = (v: Variant, size: Size) =>
  `${styles.button} ${styles[v]} ${size === "lg" ? styles.lg : ""}`;

/** Real <button>. For navigation use ButtonLink so the semantics stay correct. */
export function Button({
  variant = "primary",
  size = "md",
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  ref?: Ref<HTMLButtonElement>;
}) {
  return <button type={type} className={cls(variant, size)} {...rest} />;
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  arrow = false,
  external = false,
  children,
}: {
  href: string;
  variant?: Variant;
  /** `lg` is the hero and band size. */
  size?: Size;
  /** Adds a trailing arrow: use for the one forward action in a view. */
  arrow?: boolean;
  /** Another site: opens in a new tab, says so to screen readers. */
  external?: boolean;
  children: ReactNode;
}) {
  if (external) {
    return (
      <a href={href} className={cls(variant, size)} target="_blank" rel="noopener noreferrer">
        {children}
        <span className={styles.arrow} aria-hidden="true">
          ↗
        </span>
        <span className="sr-only"> (se abre en una pestaña nueva)</span>
      </a>
    );
  }
  return (
    <Link href={href} className={cls(variant, size)}>
      {children}
      {arrow ? (
        <span className={styles.arrow} aria-hidden="true">
          →
        </span>
      ) : null}
    </Link>
  );
}
