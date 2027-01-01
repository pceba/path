import type { Metadata } from "next";
import { Callout } from "@/components/ui/Callout";
import { LinkList, type LinkListItem } from "@/components/ui/LinkList";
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

const PLACES: readonly LinkListItem[] = [
  {
    href: ROUTES.associations,
    label: "Asociaciones y comunidades",
    text: "Un directorio de clubes universitarios y comunidades abiertas.",
  },
  {
    href: ROUTES.retoPath,
    label: "Reto Path",
    text: "Competiciones de casos co-organizadas con clubes, gratis y con rúbrica pública.",
  },
  {
    href: ROUTES.contribute,
    label: "Contribuir",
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
        <LinkList items={PLACES} columns />
        <Callout tone="info" title="Normas">
          Lo que dice la comunidad va siempre separado de lo que dicen las fuentes oficiales.
        </Callout>
      </section>
    </Page>
  );
}
