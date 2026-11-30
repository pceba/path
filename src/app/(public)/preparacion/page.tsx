import type { Metadata } from "next";
import { PrepLibrary, type PrepCard } from "@/components/library/PrepLibrary";
import { Page, PageHeader, ROUTES } from "@/components/ui";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import { getIndustry, INDUSTRIES, PREP_GUIDES, prepHref } from "../../../../content/catalog";

export const metadata: Metadata = {
  title: "Preparación",
  description: "Guías de preparación que sirven para varias industrias: entrevistas, pruebas y CV.",
};

export default function PreparationIndex() {
  const cards: PrepCard[] = PREP_GUIDES.map((g) => ({
    slug: g.slug,
    href: prepHref(g.slug),
    title: g.title,
    summary: g.summary,
    industries: g.industries,
    where:
      (g.industries.length === INDUSTRIES.length
        ? "Todas las industrias"
        : g.industries.map((s) => getIndustry(s)?.title ?? s).join(", ")) +
      (g.hasContent ? "" : ". En preparación"),
    ready: g.hasContent,
  }));
  const industries = INDUSTRIES.map((i) => ({ slug: i.slug, title: i.title }));
  return (
    <Page wide>
      <Breadcrumbs
        items={[
          { href: ROUTES.home, label: "Inicio" },
          { href: ROUTES.prep, label: "Preparación" },
        ]}
      />
      <PageHeader
        size="tool"
        title="Preparación"
        eyebrow="Guías transversales"
        lead="Lo que se prepara una vez y sirve en varias industrias: entrevistas, pruebas y CV. Cada guía dice dónde se usa."
      />

      <PrepLibrary cards={cards} industries={industries} />
    </Page>
  );
}
