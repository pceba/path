import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ButtonLink } from "@/components/ui/Button";
import { ROUTES } from "@/components/ui/site-data";

export const metadata: Metadata = {
  title: "Universidades",
  description: "Clubes, comunidades y eventos de tu universidad, en una sola vista.",
  robots: { index: false, follow: true },
};

const SECTIONS = [
  {
    title: "Todas las universidades",
    text: "Incluirá todas las universidades del registro oficial, por orden alfabético y sin clasificaciones.",
  },
  {
    title: "Una página por universidad",
    text: "Reunirá clubes, comunidades abiertas y eventos próximos de esa universidad y de su ciudad.",
  },
  {
    title: "Búsqueda por nombre o ciudad",
    text: "Permitirá filtrar por nombre de universidad o por ciudad.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      trail={[{ href: ROUTES.community, label: "Comunidad" }]}
      title="Tu universidad y entorno"
      lead="Aquí podrás buscar tu universidad y ver en una sola página los clubes, las comunidades abiertas y los eventos de tu entorno."
      statusNotice="Esta sección está en construcción. Todavía no tenemos fichas por universidad; mientras tanto puedes consultar el directorio de asociaciones o el calendario de eventos."
      actions={
        <>
          <ButtonLink href={ROUTES.associations} variant="primary">
            Ver asociaciones y comunidades
          </ButtonLink>
          <ButtonLink href={ROUTES.events} variant="secondary">
            Ver eventos
          </ButtonLink>
        </>
      }
      sections={SECTIONS}
    />
  );
}
