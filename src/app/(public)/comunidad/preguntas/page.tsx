import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ButtonLink } from "@/components/ui/Button";
import { ROUTES } from "@/components/ui/site-data";

export const metadata: Metadata = {
  title: "Preguntas y respuestas",
  description:
    "Dudas de estudiantes sobre industrias, procesos y preparación, sin mensajes privados.",
  robots: { index: false, follow: true },
};

const SECTIONS = [
  {
    title: "Preguntas recientes",
    text: "Mostrará las últimas dudas, filtrables por industria y por tema.",
  },
  {
    title: "Quién puede participar",
    text: "Se podrá leer desde los 16 años; para preguntar y responder habrá que tener 18.",
  },
  {
    title: "Comunidad y fuentes",
    text: "Las respuestas de la comunidad irán separadas de las fuentes oficiales y no contarán como dato.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      trail={[{ href: ROUTES.community, label: "Comunidad" }]}
      title="Preguntas y respuestas"
      lead="Aquí reuniremos dudas de estudiantes sobre industrias, procesos y preparación, con respuestas públicas y sin mensajes privados."
      statusNotice="Esta sección está en construcción. Todavía no está abierto el foro de preguntas; mientras tanto puedes consultar el banco de preguntas de entrevista o proponer mejoras en Contribuir."
      actions={
        <>
          <ButtonLink href={ROUTES.questionBank} variant="primary">
            Ver banco de preguntas
          </ButtonLink>
          <ButtonLink href={ROUTES.contribute} variant="secondary">
            Contribuir a Path
          </ButtonLink>
        </>
      }
      sections={SECTIONS}
    />
  );
}
