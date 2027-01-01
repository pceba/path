import type { Metadata } from "next";
import { EventsCatalog } from "@/components/events/EventsCatalog";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { Colophon } from "@/components/ui/Colophon";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { SourceList } from "@/components/ui/SourceList";
import { ReviewedBy } from "@/components/ui/Sources";
import { citiesOf, todayInSpain } from "@/lib/events/events";
import { loadEvents } from "@/lib/events/load";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import { INDUSTRIES } from "../../../../content/catalog";
import styles from "./eventos.module.css";

export const metadata: Metadata = {
  title: "Eventos",
  description:
    "Ferias de empleo, hackathons y concursos para estudiantes en España, con la web oficial de quien los organiza y las fechas solo cuando las publica.",
};

export default function EventsPage() {
  const data = loadEvents();
  const cities = citiesOf(data.events);
  const initialToday = todayInSpain();

  return (
    <>
      <Page wide>
        <PageHeader
          eyebrow="Oportunidades"
          title="Eventos para estudiantes"
          lead="Ferias de empleo, hackathons y concursos, siempre con el enlace a la web de quien los organiza. Solo mostramos una fecha si esa web la publica; si no, lo decimos."
        />
        <EventsCatalog
          events={data.events}
          cities={cities}
          industries={INDUSTRIES.map(({ slug, title }) => ({ slug, title }))}
          initialToday={initialToday}
          exportClassName={styles.export}
          exportLinkClassName={styles.exportLink}
          alertLinkClassName={styles.alertLink}
        />
        <Colophon>
          <SourceList
            title="Fuentes: la página oficial de cada evento"
            sources={data.events.map((e) => ({
              title: `${e.name}: ${e.source_url}`,
              url: e.source_url,
              accessed: e.reviewed_at,
            }))}
          />
          <ReviewedBy
            reviewer={data.reviewer}
            reviewedAt={data.reviewed_at}
            nextReview={data.next_review}
          />
        </Colophon>
      </Page>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.calendar, NEXT_STEP_ACTIONS.associations]} />
    </>
  );
}
