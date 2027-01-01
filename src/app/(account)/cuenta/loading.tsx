import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import ui from "@/components/account/account-ui.module.css";
import styles from "./loading.module.css";

export default function Loading() {
  return (
    <Page wide>
      <PageHeader title="Mi cuenta" />
      <div role="status" aria-label="Cargando tu cuenta">
        <div className={ui.sections} aria-hidden="true">
          <div className={styles.section}>
            <Skeleton width="min(13rem, 60%)" height="1.5rem" />
            <Skeleton lines={3} />
            <Skeleton width="min(11rem, 60%)" height="2.75rem" />
          </div>

          <div className={styles.section}>
            <Skeleton width="min(11rem, 55%)" height="1.4rem" />
            <Skeleton lines={2} />
            <Skeleton width="min(10rem, 60%)" height="2.5rem" />
          </div>

          <div className={styles.utilityRow}>
            <div className={styles.utilityInfo}>
              <Skeleton width="min(7rem, 40%)" height="1.25rem" />
              <Skeleton width="min(22rem, 85%)" height="1rem" />
            </div>
            <Skeleton width="min(9.5rem, 50%)" height="2.5rem" />
          </div>

          <div className={styles.section}>
            <Skeleton width="min(9rem, 45%)" height="1.4rem" />
            <Skeleton lines={2} />
            <Skeleton width="min(9.5rem, 60%)" height="2.5rem" />
          </div>

          <div className={styles.utilityRow}>
            <div className={styles.utilityInfo}>
              <Skeleton width="min(8rem, 45%)" height="1.25rem" />
              <Skeleton width="min(24rem, 90%)" height="1rem" />
            </div>
            <Skeleton width="min(11rem, 55%)" height="2.5rem" />
          </div>
        </div>
        <span className="sr-only">Cargando tu cuenta…</span>
      </div>
    </Page>
  );
}
