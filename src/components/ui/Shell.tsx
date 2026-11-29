import type { ReactNode } from "react";
import { Announcement } from "./Announcement";
import { BottomBar } from "./BottomBar";
import { Footer } from "./Footer";
import { Header } from "./Header";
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
    </>
  );
}

export { StickyActions } from "./StickyActions";

/** Centered max-width column used by pages for consistent gutters. */
export function Page({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return <div className={`${styles.page} ${narrow ? styles.narrow : ""}`}>{children}</div>;
}
