import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GuideArticleBody, guideMdxComponents } from "@/components/guide/article";
import { ChapterShell } from "@/components/guide/ChapterShell";
import { CitationEnhancer, CitationsToggle } from "@/components/guide/CitationEnhancer";
import { CopyLink } from "@/components/guide/CopyLink";
import { ErrorReportLink } from "@/components/guide/ErrorReportLink";
import { GuideToc } from "@/components/guide/GuideToc";
import { extractHeadings, makeSlugger, readingMinutes } from "@/components/guide/headings";
import { ReadingProgress } from "@/components/guide/ReadingProgress";
import { ChapterNotesPanel, StudyToolbar } from "@/components/guide/StudyToolbar";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import { Related } from "@/components/nav/Related";
import { ResourceList } from "@/components/nav/ResourceList";
import { Outline } from "@/components/outline/Outline";
import { JsonLd } from "@/components/seo/JsonLd";
import { formatDate, Page, PageHeader, ReviewedBy, ROUTES, SourceList } from "@/components/ui";
import { articleJsonLd, breadcrumbJsonLd, canonicalUrl } from "@/lib/seo/structured-data";
import {
  getIndustry,
  getPrepGuide,
  industryHref,
  PREP_GUIDES,
  pagesForPrep,
  prepHref,
  resourcesFor,
} from "../../../../../../content/catalog";
import { citedOnPrep, loadPrepGuide, loadPrepMeta, readPrepGuideSource } from "../_lib/content";
import styles from "../../preparacion.module.css";

type Params = Promise<{ guia: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  // `cv-y-carta` is the CV block at /preparacion/cv, not a guide page.
  return PREP_GUIDES.filter((g) => g.slug !== "cv-y-carta").map((g) => ({ guia: g.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const guide = getPrepGuide((await params).guia);
  if (!guide) return {};
  const path = prepHref(guide.slug);
  return {
    title: guide.title,
    description: guide.summary,
    alternates: { canonical: canonicalUrl(path) },
  };
}

export default async function PreparationGuide({ params }: { params: Params }) {
  const guide = getPrepGuide((await params).guia);
  if (!guide) notFound();

  const path = prepHref(guide.slug);
  const industries = guide.industries.flatMap((s) => getIndustry(s) ?? []);
  const pages = pagesForPrep(guide.slug);
  const hasResources = resourcesFor({ prep: guide.slug }).length > 0;
  const others = PREP_GUIDES.filter((g) => g.slug !== guide.slug && g.slug !== "cv-y-carta")
    .slice(0, 4)
    .map((g) => ({ href: prepHref(g.slug), title: g.title, summary: g.summary }));

  const loaded = guide.hasContent
    ? await Promise.all([loadPrepGuide(guide.slug), loadPrepMeta(guide.slug)]).then(
        ([mod, metaMod]) => {
          const source = readPrepGuideSource(guide.slug);
          return {
            Content: mod.default,
            meta: metaMod.meta,
            sources: metaMod.sources,
            cited: citedOnPrep(guide.slug, mod),
            toc: extractHeadings(source),
            minutes: readingMinutes(source),
          };
        },
      )
    : null;

  const Content = loaded?.Content ?? null;
  const reviewed =
    loaded && loaded.meta.reviewer && loaded.meta.reviewed_at
      ? {
          by: loaded.meta.reviewer,
          at: loaded.meta.reviewed_at,
          next: loaded.meta.next_review ?? undefined,
        }
      : null;

  // Same slugger rules as `extractHeadings`, applied in document order so every TOC link resolves.
  const slugFor = makeSlugger();
  const components = guideMdxComponents(slugFor);

  return (
    <Page wide>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Inicio", path: "/" },
          { name: "Preparación", path: ROUTES.prep },
          { name: guide.title, path },
        ])}
      />
      {loaded ? (
        <JsonLd
          data={articleJsonLd({
            title: guide.title,
            description: guide.summary,
            path,
            dateModified: loaded.meta.reviewed_at ?? undefined,
            sectionName: "Preparación",
          })}
        />
      ) : null}
      {loaded ? <ReadingProgress /> : null}
      {loaded && loaded.cited.length > 0 ? <CitationEnhancer /> : null}
      <Breadcrumbs
        items={[
          { href: ROUTES.home, label: "Inicio" },
          { href: ROUTES.prep, label: "Preparación" },
          { href: path, label: guide.title },
        ]}
      />
      <PageHeader
        size="page"
        eyebrow={loaded ? "Guía de preparación" : undefined}
        title={guide.title}
        titleId="titulo"
        lead={guide.summary}
        actions={loaded ? <CopyLink /> : undefined}
      >
        {loaded ? (
          <ul className={styles.facts}>
            <li>{loaded.minutes} min de lectura</li>
            {reviewed ? (
              <li>
                Revisada el <time dateTime={reviewed.at}>{formatDate(reviewed.at)}</time>
              </li>
            ) : null}
          </ul>
        ) : null}
      </PageHeader>

      <ChapterShell className={styles.layout} dataArticle={Boolean(loaded)}>
        <div className={styles.main}>
          {loaded && Content ? (
            <>
              <GuideToc items={loaded.toc} variant="compact" />
              <div className={styles.sheet}>
                <div className={styles.sheetControls}>
                  <StudyToolbar noteKey={`prep/${guide.slug}`} title={guide.title} href={path} />
                  {loaded.cited.length > 0 ? <CitationsToggle /> : null}
                </div>

                <ChapterNotesPanel noteKey={`prep/${guide.slug}`} title={guide.title} href={path} />

                <article id="guia-articulo" className={styles.article} aria-labelledby="titulo">
                  <GuideArticleBody>
                    <Content components={components} />
                  </GuideArticleBody>

                  <footer className={styles.articleFoot}>
                    {loaded.cited.length ? (
                      <SourceList sources={loaded.sources} only={loaded.cited} />
                    ) : null}
                    {reviewed ? (
                      <ReviewedBy
                        reviewer={reviewed.by}
                        reviewedAt={reviewed.at}
                        nextReview={reviewed.next}
                      />
                    ) : null}
                    <ErrorReportLink pagePath={path} pageTitle={`Preparación: ${guide.title}`} />
                  </footer>
                </article>
              </div>
            </>
          ) : (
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
        <aside
          className={styles.aside}
          aria-label={loaded ? "Resumen e industrias" : "Dónde se usa"}
        >
          {loaded ? <GuideToc items={loaded.toc} variant="rail" /> : null}
          <section
            aria-labelledby="industrias"
            className={`${styles.block} ${loaded ? styles.asideSection : ""}`}
          >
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
      </ChapterShell>
    </Page>
  );
}
