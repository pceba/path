import { Skeleton } from "@/components/ui";
import styles from "./postings.module.css";

/** Placeholder cards for `loading.tsx`: same grid as the real list, so nothing jumps. */
export function PostingsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status" aria-label="Cargando ofertas" className={styles.skelWrap}>
      <ul className={styles.list} aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className={`${styles.card} ${styles.skel}`}>
            <Skeleton width="40%" height="1rem" />
            <Skeleton width="85%" height="1.5rem" />
            <Skeleton width="55%" height="1rem" />
            <Skeleton width="30%" height="1rem" />
          </li>
        ))}
      </ul>
      <span className={styles.sr}>Cargando ofertas…</span>
    </div>
  );
}
