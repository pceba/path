import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import ui from "@/components/account/account-ui.module.css";
import styles from "./loading.module.css";

export default function Loading() {
  return (
    <Page wide>
      <PageHeader eyebrow="Mi cuenta" title="Mi cuenta" />
      <div role="status" aria-label="Cargando tu cuenta">
        <div className={ui.grid} aria-hidden="true">
          <div className={`${ui.wide} ${styles.card}`}>
            <Skeleton width="min(13rem, 60%)" height="1.5rem" />
            <Skeleton lines={3} />
            <Skeleton width="min(11rem, 60%)" height="2.75rem" />
          </div>

          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className={styles.card}>
              <Skeleton width="min(10rem, 55%)" height="1.4rem" />
              <Skeleton lines={2} />
              <Skeleton width="min(9.5rem, 60%)" height="2.5rem" />
            </div>
          ))}
        </div>
        <span className="sr-only">Cargando tu cuenta…</span>
      </div>
    </Page>
  );
}
