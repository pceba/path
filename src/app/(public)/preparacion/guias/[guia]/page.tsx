import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page, PageHeader, ROUTES } from "@/components/ui";
import { Outline } from "@/components/outline/Outline";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import { Related } from "@/components/nav/Related";
import { ResourceList } from "@/components/nav/ResourceList";
import {
  getIndustry,
  getPrepGuide,
  industryHref,
  PREP_GUIDES,
  pagesForPrep,
  prepHref,
  resourcesFor,
} from "../../../../../../content/catalog";
import styles from "../../preparacion.module.css";

type Params = Promise<{ guia: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  // `cv-y-carta` is the CV block at /preparacion/cv, not a guide page.
  return PREP_GUIDES.filter((g) => g.slug !== "cv-y-carta").map((g) => ({ guia: g.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const guide = getPrepGuide((await params).guia);
  return guide ? { title: guide.title, description: guide.summary } : {};
}

export default async function PreparationGuide({ params }: { params: Params }) {
  const guide = getPrepGuide((await params).guia);
  if (!guide) notFound();

  const industries = guide.industries.flatMap((s) => getIndustry(s) ?? []);
  const pages = pagesForPrep(guide.slug);
  const hasResources = resourcesFor({ prep: guide.slug }).length > 0;
  const others = PREP_GUIDES.filter((g) => g.slug !== guide.slug && g.slug !== "cv-y-carta")
    .slice(0, 4)
    .map((g) => ({ href: prepHref(g.slug), title: g.title, summary: g.summary }));

  return (
    <Page wide>
      <Breadcrumbs
        items={[
          { href: ROUTES.home, label: "Inicio" },
          { href: ROUTES.prep, label: "Preparación" },
          { href: prepHref(guide.slug), label: guide.title },
        ]}
      />
      <PageHeader size="page" title={guide.title} lead={guide.summary} />

      <div className={styles.layout}>
        <div className={styles.main}>
          {guide.hasContent ? null : (
            <Outline
              sections={[
                {
                  title: "Qué es y cuándo se usa",
                  text: "La prueba o la conversación, en qué momento del proceso aparece y qué mide.",
                },
                {
                  title: "Cómo se prepara",
                  text: "Un orden de trabajo para llegar con método, de lo básico a lo que más se valora.",
                },
                {
                  title: "Ejemplos y práctica",
                  text: "Ejemplos resueltos y ejercicios para ensayar sin cuenta y sin clave.",
                },
              ]}
            />
          )}
          {pages.length ? (
            <section aria-labelledby="paginas" className={styles.block}>
              <h2 id="paginas" className={styles.blockTitle}>
                Dónde la tratan las guías de industria
              </h2>
              <ul className={styles.list}>
                {pages.map((p) => (
                  <li key={p.href}>
                    <Link href={p.href} className={styles.row}>
                      <span className={styles.rowTitle}>{p.title}</span>
                      <span className={styles.rowText}>{p.summary}</span>
                      <span className={styles.rowMeta}>{p.industry.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {hasResources ? (
            <section aria-labelledby="recursos" className={styles.block}>
              <h2 id="recursos" className={styles.blockTitle}>
                Recursos para esta preparación
              </h2>
              <ResourceList prep={guide.slug} showIndustry />
            </section>
          ) : null}

          <Related links={others} title="Otras guías de preparación" />
        </div>
        <aside className={styles.aside} aria-label="Dónde se usa">
          <section aria-labelledby="industrias" className={styles.block}>
            <h2 id="industrias" className={styles.blockTitle}>
              Industrias que la usan
            </h2>
            <ul className={styles.chips}>
              {industries.map((i) => (
                <li key={i.slug}>
                  <Link href={industryHref(i.slug)} className={styles.chip}>
                    {i.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </Page>
  );
}
