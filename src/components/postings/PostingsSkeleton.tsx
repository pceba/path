import { Skeleton } from "@/components/ui/Skeleton";
import styles from "./postings.module.css";

/** Placeholder rows for `loading.tsx`: same cards as the real list, so nothing jumps. */
export function PostingsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div role="status" aria-label="Cargando ofertas" className={styles.skelWrap}>
      <ul className={styles.skelList} aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <li key={i} className={styles.skel}>
            <Skeleton width="55%" height="1.5rem" />
            <Skeleton width="30%" height="1rem" />
            <Skeleton width="20%" height="1rem" />
          </li>
        ))}
      </ul>
      <span className="sr-only">Cargando ofertas…</span>
    </div>
  );
}
