import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { CalendarView } from "@/components/calendar/CalendarView";
import { Page, PageHeader, ReviewedBy, SourceList } from "@/components/ui";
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
        size="tool"
        eyebrow="Herramienta"
        title="Calendario de procesos"
        lead="Ventanas de solicitud de prácticas y programas graduate. Solo mostramos una fecha si la web oficial de la empresa la publica; si no, lo decimos y te llevamos a la fuente."
      />
      <CalendarView programmes={data.programmes} companies={COMPANY_REFS} />
      <ReviewedBy
        reviewer={data.reviewer}
        reviewedAt={data.reviewed_at}
        nextReview={data.next_review}
      />
      <SourceList sources={data.sources.map((url) => ({ title: url, url }))} />
    </Page>
  );
}
