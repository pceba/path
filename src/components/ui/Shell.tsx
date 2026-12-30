import type { ReactNode } from "react";
import { Announcement } from "./Announcement";
import { BottomBar } from "./BottomBar";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { LiveRegionHost } from "./LiveRegion";
import { Toaster } from "./Toast";
import styles from "./shell.module.css";

/** Public page frame: skip link, header, main landmark, footer. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <a href="#contenido" className={styles.skip}>
        Saltar al contenido
      </a>
      <Announcement />
      <Header />
      <main id="contenido" tabIndex={-1} className={styles.main}>
        {children}
      </main>
      <Footer />
      {/* Room for the fixed phone bar, so the footer is never covered. */}
      <div className={styles.barSpace} aria-hidden="true" />
      <BottomBar />
      <Toaster />
      <LiveRegionHost />
    </>
  );
}

export { StickyActions } from "./StickyActions";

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
