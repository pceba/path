import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { SceneCards, type SceneCard } from "@/components/art/SceneCards";
import { Callout, Heading, Page, PageHeader, ROUTES } from "@/components/ui";
import styles from "./comunidad.module.css";

export const metadata: Metadata = {
  title: "Comunidad",
  description:
    "Asociaciones universitarias, Reto Path y formas de contribuir a las guías y al directorio de Path.",
};

const PLACES: readonly SceneCard[] = [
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
        eyebrow="Estudiantes, clubes y colaboraciones"
        title="Comunidad"
        lead="Encuentra clubes universitarios cerca de ti, participa en Reto Path o ayúdanos a mejorar las guías y el directorio."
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
