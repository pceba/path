import type { Metadata } from "next";
import { OutlinePage } from "@/components/outline/Outline";
import { ROUTES } from "@/components/ui";

export const metadata: Metadata = {
  title: "Comunidad",
  description:
    "Preguntas y respuestas entre estudiantes, práctica en pareja, asociaciones y universidades.",
};

const CRUMBS = [
  { href: ROUTES.home, label: "Inicio" },
  { href: ROUTES.community, label: "Comunidad" },
];

const SECTIONS = [
  {
    title: "Preguntas y respuestas",
    text: "Dudas de estudiantes por industria y por tema, sin mensajes privados.",
  },
  {
    title: "Práctica en pareja",
    text: "Encuentra a otra persona para simular entrevistas. Solo para mayores de 18 años.",
  },
  {
    title: "Asociaciones y comunidades",
    text: "Un directorio de clubes universitarios y comunidades abiertas.",
  },
  {
    title: "Reto Path",
    text: "Competiciones de casos co-organizadas con clubes universitarios, gratis y con rúbrica pública.",
  },
  {
    title: "Universidades",
    text: "Los clubes, comunidades y eventos de cada universidad, en una sola vista.",
  },
  {
    title: "Normas",
    text: "Qué se puede publicar y cómo se separa lo que dice la comunidad de lo que dicen las fuentes oficiales.",
  },
];

const LINKS = [
  {
    href: ROUTES.communityQuestions,
    label: "Preguntas y respuestas",
    text: "Dudas de estudiantes por industria.",
  },
  {
    href: ROUTES.peerPractice,
    label: "Práctica en pareja",
    text: "Encuentra pareja para simular entrevistas. 18+.",
  },
  {
    href: ROUTES.associations,
    label: "Asociaciones y comunidades",
    text: "Clubes universitarios y comunidades abiertas.",
  },
  {
    href: ROUTES.retoPath,
    label: "Reto Path",
    text: "Competiciones universitarias de casos junto a clubes colaboradores.",
  },
  {
    href: ROUTES.universities,
    label: "Universidades",
    text: "Clubes, comunidades y eventos de tu entorno.",
  },
  {
    href: ROUTES.contribute,
    label: "Contribuir",
    text: "Revisa guías o propón fuentes, clubes y eventos.",
  },
];

export default function Page() {
  return (
    <OutlinePage
      crumbs={CRUMBS}
      eyebrow="Comunidad"
      title="Comunidad"
      lead="Aprende de otros estudiantes, encuentra clubes y comunidades cerca de ti y practica entrevistas en pareja."
      sections={SECTIONS}
      links={LINKS}
      linksTitle={"Dentro de Comunidad"}
    />
  );
}
