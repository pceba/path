import { Scene } from "@/components/art/Scene";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import alerts from "@/components/alerts/alerts.module.css";
import styles from "./loading.module.css";

export default function Loading() {
  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="alerts" />}
        eyebrow="Oportunidades"
        title="Alertas de ofertas por email"
        lead="Un resumen por semana con las ofertas junior nuevas que encajan con lo que buscas. Si esa semana no hay nada nuevo para ti, no te escribimos."
      />
      <div role="status" aria-label="Cargando alertas de ofertas">
        <div className={alerts.stack} aria-hidden="true">
          <div className={styles.panel}>
            <Skeleton width="min(12rem, 60%)" height="1.5rem" />
            <Skeleton lines={3} />
          </div>

          <div className={styles.panel}>
            <Skeleton width="min(11rem, 55%)" height="1.5rem" />
            <Skeleton lines={3} />
          </div>

          <div className={alerts.actions}>
            <Skeleton width="min(11rem, 100%)" height="2.75rem" />
            <Skeleton width="min(9.5rem, 100%)" height="2.75rem" />
          </div>
        </div>
        <span className="sr-only">Cargando alertas de ofertas…</span>
      </div>
    </Page>
  );
}
