import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import outlineStyles from "@/components/outline/outline.module.css";
import { ButtonLink, Callout, ROUTES } from "@/components/ui";

export const metadata: Metadata = {
  title: "Preguntas y respuestas",
  description:
    "Dudas de estudiantes sobre industrias, procesos y preparación, sin mensajes privados.",
  robots: { index: false, follow: true },
};

const SECTIONS = [
  {
    title: "Preguntas recientes",
    text: "Las últimas dudas, filtrables por industria y por tema.",
  },
  {
    title: "Quién puede participar",
    text: "Puedes leer desde los 16 años; para preguntar y responder hay que tener 18.",
  },
  {
    title: "Comunidad y fuentes",
    text: "Las respuestas de la comunidad van separadas de las fuentes oficiales y no cuentan como dato.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      trail={[{ href: ROUTES.community, label: "Comunidad" }]}
      scene="questions"
      title="Preguntas y respuestas"
      lead="Dudas de estudiantes sobre industrias, procesos y preparación, con respuestas públicas y sin mensajes privados."
      sections={SECTIONS}
    >
      <Callout tone="info" title="Todavía no está abierta">
        Esta sección todavía no está activa. Mientras tanto, puedes repasar preguntas tipo con
        rúbrica o enviarnos una duda o corrección desde Contribuir.
        <div className={outlineStyles.actions}>
          <ButtonLink href={ROUTES.questionBank}>Ir al banco de preguntas</ButtonLink>
          <ButtonLink href={ROUTES.contribute} variant="secondary">
            Ir a Contribuir
          </ButtonLink>
        </div>
      </Callout>
    </OutlinePage>
  );
}
