import type { Metadata } from "next";
import { SceneCards, type SceneCard } from "@/components/art/SceneCards";
import { Callout } from "@/components/ui/Callout";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import { Heading } from "@/components/ui/Typography";
import styles from "./comunidad.module.css";

export const metadata: Metadata = {
  title: "Comunidad",
  description:
    "Asociaciones universitarias, Reto Path y formas de contribuir a las guías y al directorio de Path.",
};

const PLACES: readonly SceneCard[] = [
  {
    href: ROUTES.associations,
    title: "Asociaciones y comunidades",
    text: "Un directorio de clubes universitarios y comunidades abiertas.",
  },
  {
    href: ROUTES.retoPath,
    title: "Reto Path",
    text: "Competiciones de casos co-organizadas con clubes, gratis y con rúbrica pública.",
  },
  {
    href: ROUTES.contribute,
    title: "Contribuir",
    text: "Revisa guías o propón fuentes, clubes y eventos.",
  },
];

export default function CommunityPage() {
  return (
    <Page wide>
      <PageHeader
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
