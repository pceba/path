import { Skeleton } from "@/components/ui/Skeleton";
import admin from "./admin.module.css";
import styles from "./loading.module.css";

const STAT_CARDS = 4;
const TAB_ITEMS = 4;
const LIST_CARDS = 3;

export default function Loading() {
  return (
    <div role="status" aria-label="Cargando panel de administración">
      <div aria-hidden="true">
        <div className={admin.pageHeader}>
          <div className={styles.headerStack}>
            <Skeleton width="min(14rem, 70%)" height="2rem" />
            <Skeleton width="min(26rem, 100%)" height="1rem" />
          </div>
        </div>

        <div className={admin.statBar}>
          {Array.from({ length: STAT_CARDS }, (_, i) => (
            <div key={i} className={`${admin.statItem} ${styles.statStack}`}>
              <Skeleton width="65%" height="0.85rem" />
              <Skeleton width="4rem" height="1.75rem" />
            </div>
          ))}
        </div>

        <div className={styles.tabRow}>
          {Array.from({ length: TAB_ITEMS }, (_, i) => (
            <Skeleton key={i} width="min(7.5rem, 45%)" height="2.25rem" />
          ))}
        </div>

        <div className={admin.list}>
          {Array.from({ length: LIST_CARDS }, (_, i) => (
            <div key={i} className={admin.queueItem}>
              <div className={admin.metaLine}>
                <Skeleton width="4.5rem" height="1.15rem" />
                <Skeleton width="5.5rem" height="1rem" />
                <Skeleton width="7rem" height="1rem" />
              </div>
              <Skeleton width="55%" height="1.4rem" />
              <Skeleton lines={2} />
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Cargando panel de administración…</span>
    </div>
  );
}
