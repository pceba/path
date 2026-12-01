import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ROUTES } from "@/components/ui";

export const metadata: Metadata = {
  title: "Banco de preguntas",
  description: "Preguntas tipo por industria y una rúbrica que puedes imprimir.",
};

const CRUMBS = [
  { href: ROUTES.home, label: "Inicio" },
  { href: ROUTES.prep, label: "Preparación" },
  { href: ROUTES.questionBank, label: "Banco de preguntas" },
];

const SECTIONS = [
  {
    title: "Preguntas por industria",
    text: "Preguntas de conocimiento, de caso y de comportamiento, filtrables por industria y por prueba.",
  },
  {
    title: "Rúbrica imprimible",
    text: "Una hoja para puntuar una respuesta con criterios claros, sola o con otra persona.",
  },
  {
    title: "Cómo usarlo",
    text: "Un orden para ensayar: elegir preguntas, responder en voz alta y puntuarte con la rúbrica.",
  },
];

const LINKS = [
  {
    href: ROUTES.practiceAi,
    label: "Práctica con IA",
    text: "Ensaya una entrevista con tu propia clave.",
  },
  {
    href: ROUTES.prep,
    label: "Preparación",
    text: "Las guías de selección, los ejercicios y los recursos.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      crumbs={CRUMBS}
      eyebrow="Preparación"
      title="Banco de preguntas y rúbricas"
      lead="Preguntas tipo de procesos de selección, agrupadas por industria y por tipo de prueba, con una rúbrica para evaluar tus respuestas."
      sections={SECTIONS}
      links={LINKS}
    />
  );
}
