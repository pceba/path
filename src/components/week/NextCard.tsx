"use client";

import type { ReactNode } from "react";
import { ButtonLink, Card } from "@/components/ui";
import type { Programme } from "@/lib/calendar/types";
import type { WeekApplication } from "@/lib/week/types";
import { ActionLink } from "./ActionLink";
import { useWeek } from "./useWeek";
import styles from "./week.module.css";

/**
 * "Lo siguiente": the one best action of the week, with a way to the full list. Always shows,
 * with a way in when there is no data yet.
 */
export function NextCard({
  programmes,
  remote = null,
}: {
  programmes: Programme[];
  remote?: WeekApplication[] | null;
}) {
  const week = useWeek({ programmes, remote });

  const total = week.actions.length;
  const doneCount = week.actions.filter((a) => week.done.has(a.id)).length;
  const { next } = week;

  let title = "Tu semana";
  let body = "Calculando…";
  let action: ReactNode = null;
  let meta: string | null = null;

  if (week.ready && !week.hasData) {
    title = "Tu semana";
    body = "Aún no hay nada tuyo en este navegador. Empieza por el camino de cuatro pasos.";
    action = (
      <ButtonLink href="/empezar" variant="accent" arrow>
        Empezar
      </ButtonLink>
    );
  } else if (week.ready && next) {
    title = next.title;
    body = next.why;
    meta = `${doneCount} de ${total} hechas esta semana`;
    action = (
      <div className={styles.row}>
        {next.external ? (
          <ActionLink action={next} />
        ) : (
          <ButtonLink href={next.href} variant="accent" arrow>
            {next.cta}
          </ButtonLink>
        )}
        <ButtonLink href="/semana" variant="secondary">
          Ver mi semana
        </ButtonLink>
      </div>
    );
  } else if (week.ready) {
    title = total === 0 ? "Nada urgente esta semana" : "Semana completada";
    body =
      total === 0
        ? "No tienes pasos con fecha ni nada pendiente."
        : "Has hecho todo lo de esta semana. La lista se renueva el lunes.";
    action = (
      <ButtonLink href="/semana" variant="secondary">
        Ver mi semana
      </ButtonLink>
    );
  }

  return (
    <Card
      headingLevel="h2"
      eyebrow="Lo siguiente"
      title={title}
      footer={action ? <div>{action}</div> : undefined}
    >
      <div className={styles.card}>
        <p className={styles.cardWhy}>{body}</p>
        {meta ? <p className={styles.cardMeta}>{meta}</p> : null}
      </div>
    </Card>
  );
}
