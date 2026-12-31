import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import outlineStyles from "@/components/outline/outline.module.css";
import { ButtonLink, Callout, ROUTES } from "@/components/ui";

export const metadata: Metadata = {
  title: "Universidades",
  description: "Clubes, comunidades y eventos de tu universidad, en una sola vista.",
  robots: { index: false, follow: true },
};

const SECTIONS = [
  {
    title: "Todas las universidades",
    text: "La lista incluye todas las universidades del registro oficial, por orden alfabético y sin clasificaciones.",
  },
  {
    title: "Una página por universidad",
    text: "Clubes, comunidades abiertas y eventos próximos de esa universidad y de su ciudad.",
  },
  {
    title: "Buscar",
    text: "Por nombre de universidad o por ciudad.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      trail={[{ href: ROUTES.community, label: "Comunidad" }]}
      scene="university"
      title="Tu universidad y entorno"
      lead="Busca tu universidad y mira en una sola página los clubes, las comunidades abiertas y los eventos de tu entorno."
      sections={SECTIONS}
    >
      <Callout tone="info" title="Todavía no está abierta">
        Esta vista por universidad todavía no está activa. Mientras tanto, puedes consultar el
        directorio de asociaciones o el radar de eventos.
        <div className={outlineStyles.actions}>
          <ButtonLink href={ROUTES.associations}>Ver asociaciones y comunidades</ButtonLink>
          <ButtonLink href={ROUTES.events} variant="secondary">
            Ver eventos
          </ButtonLink>
        </div>
      </Callout>
    </OutlinePage>
  );
}
