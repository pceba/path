import type { Metadata } from "next";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { formatDate } from "@/components/ui/Sources";
import { ROUTES } from "@/components/ui/site-data";
import { ResourceLibrary, type ResourceCard } from "@/components/library/ResourceLibrary";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import { getIndustry, INDUSTRIES, RESOURCE_TYPES, resourcesFor } from "../../../../content/catalog";
import styles from "./recursos.module.css";

export const metadata: Metadata = {
  title: "Recursos",
  description:
    "Webs oficiales, guías y material para practicar, con la fecha en que los revisamos.",
};

export default function ResourcesPage() {
  const cards: ResourceCard[] = resourcesFor({}).map((r) => ({
    id: r.id,
    title: r.title,
    url: r.url,
    type: r.type,
    typeLabel: RESOURCE_TYPES.find((t) => t.slug === r.type)?.one ?? r.type,
    publisher: r.publisher,
    industries: r.industries.map((s) => getIndustry(s)?.title ?? s).join(", "),
    industrySlugs: r.industries,
    note: r.note,
    checked: r.checked,
    checkedLabel: formatDate(r.checked),
  }));

  return (
    <>
      <Page wide>
        <PageHeader
          trail={[{ href: ROUTES.prep, label: "Preparación" }]}
          title="Recursos revisados"
          lead="Material para prepararte, con la fecha en que una persona abrió cada enlace por última vez."
        />

        <div className={styles.results}>
          <ResourceLibrary
            cards={cards}
            emptyText="Todavía no hay recursos revisados con estos filtros."
            industries={INDUSTRIES.map(({ slug, title }) => ({ slug, title }))}
            resourceTypes={RESOURCE_TYPES.map(({ slug, label }) => ({ slug, label }))}
            resetHref={ROUTES.resources}
          />
        </div>
      </Page>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.prep, NEXT_STEP_ACTIONS.offers]} />
    </>
  );
}
