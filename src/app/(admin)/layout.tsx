import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LiveRegionHost } from "@/components/ui/LiveRegion";
import { Tag } from "@/components/ui/Tag";
import styles from "./admin/admin.module.css";

export const metadata: Metadata = {
  title: {
    default: "Administración",
    template: "%s | Administración | Path",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <a href="#contenido" className={styles.skip}>
        Saltar al contenido
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link href="/" className={styles.brand}>
            Path
          </Link>
          <Tag>Administración interna</Tag>
          <nav aria-label="Navegación de administración" className={styles.headerNav}>
            <Link href="/admin" className={styles.navLink}>
              Panel
            </Link>
            <Link href="/cuenta" className={styles.navLink}>
              Mi cuenta
            </Link>
          </nav>
        </div>
      </header>
      <main id="contenido" tabIndex={-1} className={styles.main}>
        {children}
      </main>
      <LiveRegionHost />
    </div>
  );
}
