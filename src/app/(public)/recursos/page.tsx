import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { Chip } from "@/components/ui/Chip";
import { FilterGroup } from "@/components/ui/FilterBar";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";
import { formatDate } from "@/components/ui/Sources";
import { ResourceLibrary, type ResourceCard } from "@/components/library/ResourceLibrary";
import { getIndustry, INDUSTRIES, RESOURCE_TYPES, resourcesFor } from "../../../../content/catalog";
import styles from "./recursos.module.css";

export const metadata: Metadata = {
  title: "Recursos",
  description:
    "Webs oficiales, guías y material para practicar, con la fecha en que los revisamos.",
};

type Search = Promise<{
  industria?: string | string[];
  tipo?: string | string[];
  q?: string | string[];
  guardados?: string | string[];
}>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Filter URL that keeps the other filters. A null value clears that filter. */
function href(
  industria: string | null,
  tipo: string | null,
  query: string | null,
  guardados: boolean,
) {
  const q = new URLSearchParams();
  if (industria) q.set("industria", industria);
  if (tipo) q.set("tipo", tipo);
  if (query) q.set("q", query);
  if (guardados) q.set("guardados", "1");
  const s = q.toString();
  return s ? `${ROUTES.resources}?${s}` : ROUTES.resources;
}

export default async function ResourcesPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  // Unknown values are ignored instead of producing an empty page nobody can explain.
  const industria = INDUSTRIES.find((i) => i.slug === first(sp.industria))?.slug ?? null;
  const tipo = RESOURCE_TYPES.find((t) => t.slug === first(sp.tipo))?.slug ?? null;
  const rawQuery = first(sp.q);
  const query = rawQuery && rawQuery.trim() ? rawQuery : null;
  const guardados = first(sp.guardados) === "1";

  const cards: ResourceCard[] = resourcesFor({
    industry: industria ?? undefined,
    type: tipo ?? undefined,
  }).map((r) => ({
    id: r.id,
    title: r.title,
    url: r.url,
    type: r.type,
    typeLabel: RESOURCE_TYPES.find((t) => t.slug === r.type)?.one ?? r.type,
    publisher: r.publisher,
    industries: r.industries.map((s) => getIndustry(s)?.title ?? s).join(", "),
    note: r.note,
    checked: r.checked,
    checkedLabel: formatDate(r.checked),
  }));

  const serverFilters = {
    basePath: ROUTES.resources,
    industry: industria,
    type: tipo,
    industries: INDUSTRIES.map((i) => ({ slug: i.slug, title: i.title })),
    types: RESOURCE_TYPES.map((t) => ({ slug: t.slug, label: t.label })),
  };

  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="resources" />}
        trail={[{ href: ROUTES.prep, label: "Preparación" }]}
        title="Recursos revisados"
        lead="Material para prepararte, con la fecha en que una persona abrió cada enlace por última vez."
      />

      <div className={styles.results}>
        <ResourceLibrary
          cards={cards}
          emptyText="Todavía no hay recursos revisados con estos filtros."
          activeFilters={Number(Boolean(industria)) + Number(Boolean(tipo))}
          resetHref={ROUTES.resources}
          serverFilters={serverFilters}
          filters={
            <>
              <FilterGroup label="Industria">
                <Chip href={href(null, tipo, query, guardados)} scroll={false} pressed={!industria}>
                  Todas
                </Chip>
                {INDUSTRIES.map((i) => (
                  <Chip
                    key={i.slug}
                    href={href(i.slug, tipo, query, guardados)}
                    scroll={false}
                    pressed={industria === i.slug}
                  >
                    {i.title}
                  </Chip>
                ))}
              </FilterGroup>
              <FilterGroup label="Tipo">
                <Chip href={href(industria, null, query, guardados)} scroll={false} pressed={!tipo}>
                  Todos
                </Chip>
                {RESOURCE_TYPES.map((t) => (
                  <Chip
                    key={t.slug}
                    href={href(industria, t.slug, query, guardados)}
                    scroll={false}
                    pressed={tipo === t.slug}
                  >
                    {t.label}
                  </Chip>
                ))}
              </FilterGroup>
            </>
          }
        />
      </div>
    </Page>
  );
}
