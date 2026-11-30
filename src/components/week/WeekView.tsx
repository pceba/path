"use client";

import { RouteArt } from "@/components/data-views/RouteArt";
import { ButtonLink, Checkbox, EmptyState, Progress } from "@/components/ui";
import type { Programme } from "@/lib/calendar/types";
import type { WeekApplication } from "@/lib/week/types";
import { ActionLink } from "./ActionLink";
import { useWeek } from "./useWeek";
import styles from "./week.module.css";

/**
 * `/semana`: up to five things for this week, the best next one first. Everything is derived in
 * the browser from the tracker, the calendar, the onboarding path and the saved profile; the only
 * thing stored is which items were ticked (`path.week.v1`, reset every Monday).
 */
export function WeekView({
  programmes,
  remote = null,
}: {
  programmes: Programme[];
  remote?: WeekApplication[] | null;
}) {
  const week = useWeek({ programmes, remote });

  if (!week.ready) {
    return <div className={`${styles.wrap} ${styles.pending}`} aria-busy="true" />;
  }

  if (!week.hasData) {
    return (
      <div className={styles.wrap}>
        <EmptyState
          headingLevel="h2"
          illustration={<RouteArt kind="week" />}
          title="Tu semana está en blanco"
          action={
            <ButtonLink href="/empezar" variant="accent" arrow>
              Empezar
            </ButtonLink>
          }
        >
          Aún no hay nada tuyo en este navegador. Sigue el camino de cuatro pasos y aquí aparecerá
          lo siguiente que te toca hacer.
        </EmptyState>
      </div>
    );
  }

  if (week.actions.length === 0) {
    return (
      <div className={styles.wrap}>
        <EmptyState
          headingLevel="h2"
          illustration={<RouteArt kind="dates" />}
          title="Nada urgente esta semana"
          action={
            <div className={styles.row}>
              <ButtonLink href="/ofertas" variant="accent">
                Ver ofertas
              </ButtonLink>
              <ButtonLink href="/practica" variant="secondary">
                Practicar
              </ButtonLink>
            </div>
          }
        >
          No tienes pasos con fecha ni nada pendiente. Es buen momento para mirar ofertas nuevas o
          ensayar una entrevista.
        </EmptyState>
      </div>
    );
  }

  const total = week.actions.length;
  const doneCount = week.actions.filter((a) => week.done.has(a.id)).length;
  const { next } = week;

  return (
    <div className={styles.layout}>
      <section className={styles.feature} aria-labelledby="semana-next">
        <p className={styles.eyebrow}>Lo siguiente</p>
        {next ? (
          <>
            <h2 id="semana-next" className={styles.featureTitle}>
              {next.title}
            </h2>
            <p className={styles.featureWhy}>{next.why}</p>
            {next.external ? (
              <ActionLink action={next} />
            ) : (
              <div>
                <ButtonLink href={next.href} variant="accent" arrow>
                  {next.cta}
                </ButtonLink>
              </div>
            )}
          </>
        ) : (
          <>
            <h2 id="semana-next" className={styles.featureTitle}>
              Semana completada
            </h2>
            <p className={styles.featureWhy}>
              Has hecho todo lo de esta semana. La lista se renueva el lunes.
            </p>
            <div className={styles.row}>
              <ButtonLink href="/ofertas" variant="secondary">
                Ver ofertas
              </ButtonLink>
              <ButtonLink href="/practica" variant="secondary">
                Practicar
              </ButtonLink>
            </div>
          </>
        )}
        <p className={styles.count} aria-live="polite">
          {doneCount} de {total} {total === 1 ? "hecha" : "hechas"} esta semana
        </p>
      </section>

      <section className={styles.sectionHead} aria-labelledby="semana-lista">
        <h2 id="semana-lista" className={styles.sectionTitle}>
          Tu semana
        </h2>
        <Progress
          label="Acciones de la semana hechas"
          value={doneCount}
          max={total}
          showValue={false}
        />
        <ol className={styles.list}>
          {week.actions.map((action) => {
            const isDone = week.done.has(action.id);
            return (
              <li
                key={action.id}
                className={styles.item}
                data-done={isDone}
                data-testid="week-item"
              >
                <Checkbox checked={isDone} onChange={() => week.toggle(action.id)}>
                  <span className={styles.title}>{action.title}</span>
                </Checkbox>
                <p className={styles.why}>{action.why}</p>
                <div className={styles.links}>
                  <ActionLink action={action} />
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
