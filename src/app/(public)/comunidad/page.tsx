import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { SceneCards, type SceneCard } from "@/components/art/SceneCards";
import { Callout, Heading, Page, PageHeader, ROUTES } from "@/components/ui";
import styles from "./comunidad.module.css";

export const metadata: Metadata = {
  title: "Comunidad",
  description:
    "Preguntas y respuestas entre estudiantes, práctica en pareja, asociaciones y universidades.",
};

const PLACES: readonly SceneCard[] = [
  {
    href: ROUTES.communityQuestions,
    scene: "questions",
    title: "Preguntas y respuestas",
    text: "Dudas de estudiantes por industria y por tema, sin mensajes privados.",
    status: "En construcción",
  },
  {
    href: ROUTES.peerPractice,
    scene: "practice",
    title: "Práctica en pareja (18+)",
    text: "Simulacros de entrevista con otra persona. Solo para mayores de 18 años.",
    status: "En construcción",
  },
  {
    href: ROUTES.associations,
    scene: "community",
    title: "Asociaciones y comunidades",
    text: "Un directorio de clubes universitarios y comunidades abiertas.",
  },
  {
    href: ROUTES.retoPath,
    scene: "challenge",
    title: "Reto Path",
    text: "Competiciones de casos co-organizadas con clubes, gratis y con rúbrica pública.",
  },
  {
    href: ROUTES.universities,
    scene: "university",
    title: "Universidades",
    text: "Los clubes, comunidades y eventos de cada universidad, en una sola vista.",
    status: "En construcción",
  },
  {
    href: ROUTES.contribute,
    scene: "contribute",
    title: "Contribuir",
    text: "Revisa guías o propón fuentes, clubes y eventos.",
  },
];

export default function CommunityPage() {
  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="community" />}
        eyebrow="Estudiantes, clubes y universidades"
        title="Comunidad"
        lead="Aprende de otros estudiantes, encuentra clubes y comunidades cerca de ti y practica entrevistas en pareja."
      />
      <section aria-labelledby="dentro" className={styles.places}>
        <Heading level="h2" id="dentro">
          Dentro de Comunidad
        </Heading>
        <SceneCards items={PLACES} />
        <Callout tone="info" title="Normas">
          Lo que dice la comunidad va siempre separado de lo que dicen las fuentes oficiales.
        </Callout>
      </section>
    </Page>
  );
}
