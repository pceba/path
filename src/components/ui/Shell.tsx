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
