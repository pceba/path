import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ROUTES } from "@/components/ui";

export const metadata: Metadata = {
  title: "Preguntas y respuestas",
  description:
    "Dudas de estudiantes sobre industrias, procesos y preparación, sin mensajes privados.",
};

const CRUMBS = [
  { href: ROUTES.home, label: "Inicio" },
  { href: ROUTES.community, label: "Comunidad" },
  { href: ROUTES.communityQuestions, label: "Preguntas y respuestas" },
];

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

const LINKS = [
  {
    href: ROUTES.community,
    label: "Comunidad",
    text: "Todo lo que hay en Comunidad.",
  },
  {
    href: ROUTES.prep,
    label: "Preparación",
    text: "Las guías, ejercicios y práctica de Path.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      crumbs={CRUMBS}
      eyebrow="Comunidad"
      scene="questions"
      title="Preguntas y respuestas"
      lead="Dudas de estudiantes sobre industrias, procesos y preparación, con respuestas públicas y sin mensajes privados."
      sections={SECTIONS}
      links={LINKS}
    />
  );
}
