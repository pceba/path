import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { CalendarView } from "@/components/calendar/CalendarView";
import { Colophon } from "@/components/ui/Colophon";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { SourceList } from "@/components/ui/SourceList";
import { ReviewedBy } from "@/components/ui/Sources";
import { loadProgrammes } from "@/lib/calendar/programmes";
import { COMPANY_REFS } from "@/lib/companies/data";

export const metadata: Metadata = {
  title: "Calendario de procesos",
  description:
    "Cuándo abren los programas de prácticas y graduate de las empresas que cubrimos, según sus webs oficiales.",
};

export default function CalendarioPage() {
  const data = loadProgrammes();
  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="calendar" />}
        eyebrow="Oportunidades"
        title="Calendario de procesos"
        lead="Ventanas de solicitud de prácticas y programas graduate. Solo mostramos una fecha si la web oficial de la empresa la publica; si no, lo decimos y te llevamos a la fuente."
      />
      <CalendarView programmes={data.programmes} companies={COMPANY_REFS} />
      <Colophon>
        <SourceList sources={data.sources.map((url) => ({ title: url, url }))} />
        <ReviewedBy
          reviewer={data.reviewer}
          reviewedAt={data.reviewed_at}
          nextReview={data.next_review}
        />
      </Colophon>
    </Page>
  );
}
