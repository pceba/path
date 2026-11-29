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

/**
 * Slot for the one primary action of a page (add an application, send an answer). Render it at
 * the end of the page content: it sticks to the bottom of the viewport, just above the phone
 * bottom bar (and the home indicator), and rides down when that bar hides on scroll. From 768 px
 * up it is a normal block that sticks at the viewport edge. Never put more than one on a page.
 */
export function StickyActions({
  children,
  label = "Acciones",
}: {
  children: ReactNode;
  /** Accessible name of the group. */
  label?: string;
}) {
  return (
    <div role="group" aria-label={label} className={styles.sticky}>
      {children}
    </div>
  );
}

/** Centered max-width column used by pages for consistent gutters. */
export function Page({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return <div className={`${styles.page} ${narrow ? styles.narrow : ""}`}>{children}</div>;
}
