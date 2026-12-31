import { Scene } from "@/components/art/Scene";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import tracker from "@/components/tracker/tracker.module.css";
import styles from "./loading.module.css";

const COLUMNS = 3;
const CARDS_PER_COLUMN = 2;

export default function Loading() {
  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="tracker" />}
        eyebrow="Oportunidades"
        title="Mis candidaturas"
        lead="Un tablero sencillo para no perder el hilo de lo que has enviado y lo que toca hacer."
      />
      <div role="status" aria-label="Cargando tus candidaturas">
        <div className={tracker.tracker} aria-hidden="true">
          <div className={tracker.bar}>
            <Skeleton width="min(14rem, 100%)" height="2.75rem" />
            <div className={tracker.barActions}>
              <Skeleton width="min(11rem, 100%)" height="2.75rem" />
              <Skeleton width="min(7rem, 100%)" height="2.75rem" />
            </div>
          </div>

          <div className={tracker.board}>
            {Array.from({ length: COLUMNS }, (_, col) => (
              <div key={col} className={`${tracker.column} ${tracker.columnFilled}`}>
                <div className={styles.colHead}>
                  <Skeleton width="55%" height="1.1rem" />
                  <Skeleton width="1.75rem" height="1.5rem" />
                </div>
                <ul className={tracker.cards}>
                  {Array.from({ length: CARDS_PER_COLUMN }, (_, card) => (
                    <li key={card} className={styles.card}>
                      <Skeleton width="65%" height="1.2rem" />
                      <Skeleton width="45%" height="0.95rem" />
                      <Skeleton lines={2} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <span className="sr-only">Cargando tus candidaturas…</span>
      </div>
    </Page>
  );
}
