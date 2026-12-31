import { Scene } from "@/components/art/Scene";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import styles from "./loading.module.css";

export default function Loading() {
  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="fit" />}
        eyebrow="Oportunidades"
        title="Tu encaje"
        lead="Sube tu CV, revisa lo que detectamos y mira qué ofertas te conviene revisar primero. No necesitas cuenta."
      />
      <div role="status" aria-label="Cargando Tu encaje">
        <div className={styles.stack} aria-hidden="true">
          <div className={styles.section}>
            <Skeleton width="min(16rem, 70%)" height="1.5rem" />
            <div className={styles.dropCard}>
              <div className={styles.dropRow}>
                <Skeleton width="min(15rem, 65%)" height="1.4rem" />
                <Skeleton width="min(10rem, 45%)" height="2.75rem" />
              </div>
              <Skeleton lines={2} />
            </div>
          </div>

          <div className={styles.section}>
            <Skeleton width="min(18rem, 75%)" height="1.5rem" />
            <ul className={styles.list}>
              {Array.from({ length: 4 }, (_, i) => (
                <li key={i} className={styles.row}>
                  <Skeleton width="28%" height="0.9rem" />
                  <Skeleton width="62%" height="1.5rem" />
                  <Skeleton width="36%" height="1rem" />
                  <div className={styles.tags}>
                    <Skeleton width="5.5rem" height="1.5rem" />
                    <Skeleton width="4.5rem" height="1.5rem" />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <span className="sr-only">Cargando Tu encaje…</span>
      </div>
    </Page>
  );
}
