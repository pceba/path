import type { ReactNode } from "react";
import styles from "./shell.module.css";

/**
 * Centered max-width column used by pages for consistent gutters. Width by page type, never by
 * taste (table in src/components/ui/README.md): reading pages use the default `--page-max`,
 * tools and listings pass `wide` (`--page-wide`, fluid gutters), forms pass `narrow`.
 */
export function Page({
  children,
  narrow = false,
  wide = false,
}: {
  children: ReactNode;
  narrow?: boolean;
  wide?: boolean;
}) {
  const width = wide ? styles.wide : narrow ? styles.narrow : "";
  // data-page-width lets the header and footer line up with a wide page (globals.css).
  return (
    <div className={`${styles.page} ${width}`} data-page-width={wide ? "wide" : undefined}>
      {children}
    </div>
  );
}
