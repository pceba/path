import type { Metadata } from "next";
import Link from "next/link";
import { Scene } from "@/components/art/Scene";
import { Chip, FilterGroup, formatDate, Page, PageHeader, ROUTES } from "@/components/ui";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import { ResourceLibrary, type ResourceCard } from "@/components/library/ResourceLibrary";
import { getIndustry, INDUSTRIES, RESOURCE_TYPES, resourcesFor } from "../../../../content/catalog";
import styles from "./recursos.module.css";

export const metadata: Metadata = {
  title: "Recursos",
  description:
    "Webs oficiales, guías y material para practicar, con la fecha en que los revisamos.",
};

type Search = Promise<{ industria?: string | string[]; tipo?: string | string[] }>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Filter URL that keeps the other filter. A null value clears that filter. */
function href(industria: string | null, tipo: string | null) {
  const q = new URLSearchParams();
  if (industria) q.set("industria", industria);
  if (tipo) q.set("tipo", tipo);
  const s = q.toString();
  return s ? `${ROUTES.resources}?${s}` : ROUTES.resources;
}

export default async function ResourcesPage({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  // Unknown values are ignored instead of producing an empty page nobody can explain.
  const industria = INDUSTRIES.find((i) => i.slug === first(sp.industria))?.slug ?? null;
  const tipo = RESOURCE_TYPES.find((t) => t.slug === first(sp.tipo))?.slug ?? null;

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

  return (
    <Page wide>
      <Breadcrumbs
        items={[
          { href: ROUTES.home, label: "Inicio" },
          { href: ROUTES.resources, label: "Recursos" },
        ]}
      />
      <PageHeader
        aside={<Scene kind="resources" />}
        size="tool"
        eyebrow="Material revisado"
        title="Recursos revisados"
        lead="Material para prepararte, con la fecha en que una persona abrió cada enlace por última vez."
      />

      <div className={styles.results}>
        <ResourceLibrary
          cards={cards}
          emptyText="Todavía no hay recursos revisados con estos filtros."
          activeFilters={Number(Boolean(industria)) + Number(Boolean(tipo))}
          filters={
            <>
              <FilterGroup label="Industria">
                <Chip href={href(null, tipo)} scroll={false} pressed={!industria}>
                  Todas
                </Chip>
                {INDUSTRIES.map((i) => (
                  <Chip
                    key={i.slug}
                    href={href(i.slug, tipo)}
                    scroll={false}
                    pressed={industria === i.slug}
                  >
                    {i.title}
                  </Chip>
                ))}
              </FilterGroup>
              <FilterGroup label="Tipo">
                <Chip href={href(industria, null)} scroll={false} pressed={!tipo}>
                  Todas
                </Chip>
                {RESOURCE_TYPES.map((t) => (
                  <Chip
                    key={t.slug}
                    href={href(industria, t.slug)}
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
        {industria || tipo ? (
          <p>
            <Link href={ROUTES.resources} className={styles.clear}>
              Quitar los filtros
            </Link>
          </p>
        ) : null}
      </div>
    </Page>
  );
}
