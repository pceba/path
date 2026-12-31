import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GuideArticleBody, guideMdxComponents } from "@/components/guide/article";
import { ChapterHeader } from "@/components/guide/ChapterHeader";
import { ChapterShell } from "@/components/guide/ChapterShell";
import { CitationEnhancer, CitationsToggle } from "@/components/guide/CitationEnhancer";
import { CopyLink } from "@/components/guide/CopyLink";
import { ErrorReportLink } from "@/components/guide/ErrorReportLink";
import { GuideToc } from "@/components/guide/GuideToc";
import { extractHeadings, makeSlugger, readingMinutes } from "@/components/guide/headings";
import guide from "@/components/guide/guide.module.css";
import { PREP_PHOTOS } from "@/components/guide/prep-photos";
import { ReadingProgress } from "@/components/guide/ReadingProgress";
import { ChapterNotesPanel, StudyToolbar } from "@/components/guide/StudyToolbar";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import { PrepNav } from "@/components/nav/PrepNav";
import { Related } from "@/components/nav/Related";
import { ResourceList } from "@/components/nav/ResourceList";
import { Outline } from "@/components/outline/Outline";
import { JsonLd } from "@/components/seo/JsonLd";
import { Colophon } from "@/components/ui/Colophon";
import { Page } from "@/components/ui/Page";
import { ROUTES } from "@/components/ui/site-data";
import { SourceList } from "@/components/ui/SourceList";
import { formatDate, ReviewedBy } from "@/components/ui/Sources";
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
import { IndustryThumb } from "./IndustryThumb";
import styles from "./guia.module.css";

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
  const prep = getPrepGuide((await params).guia);
  if (!prep) notFound();

  const path = prepHref(prep.slug);
  const industries = prep.industries.flatMap((s) => getIndustry(s) ?? []);
  const pages = pagesForPrep(prep.slug);
  const hasResources = resourcesFor({ prep: prep.slug }).length > 0;
  const others = PREP_GUIDES.filter((g) => g.slug !== prep.slug && g.slug !== "cv-y-carta")
    .slice(0, 6)
    .map((g) => ({ href: prepHref(g.slug), title: g.title, summary: g.summary }));

  const loaded = prep.hasContent
    ? await Promise.all([loadPrepGuide(prep.slug), loadPrepMeta(prep.slug)]).then(
        ([mod, metaMod]) => {
          const source = readPrepGuideSource(prep.slug);
          return {
            Content: mod.default,
            meta: metaMod.meta,
            sources: metaMod.sources,
            cited: citedOnPrep(prep.slug, mod),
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
          { name: prep.title, path },
        ])}
      />
      {loaded ? (
        <JsonLd
          data={articleJsonLd({
            title: prep.title,
            description: prep.summary,
            path,
            dateModified: loaded.meta.reviewed_at ?? undefined,
            sectionName: "Preparación",
          })}
        />
      ) : null}
      {loaded ? <ReadingProgress /> : null}
      {loaded && loaded.cited.length > 0 ? <CitationEnhancer /> : null}
      <Breadcrumbs items={[{ href: ROUTES.prep, label: "Preparación" }]} />
      <ChapterShell className={guide.layout} dataArticle={Boolean(loaded)}>
        <PrepNav current={prep.slug} toc={loaded?.toc} />

        <div className={guide.sheet}>
          <ChapterHeader
            eyebrow="Guía de preparación"
            title={prep.title}
            titleId="titulo"
            lead={prep.summary}
            photo={PREP_PHOTOS[prep.slug]}
            facts={
              loaded
                ? [
                    `${loaded.minutes} min de lectura`,
                    ...(reviewed
                      ? [
                          <>
                            Revisada el{" "}
                            <time dateTime={reviewed.at}>{formatDate(reviewed.at)}</time>
                          </>,
                        ]
                      : []),
                  ]
                : undefined
            }
            actions={
              loaded ? (
                <>
                  <StudyToolbar noteKey={`prep/${prep.slug}`} title={prep.title} href={path} />
                  {loaded.cited.length > 0 ? <CitationsToggle /> : null}
                  <CopyLink variant="quiet" />
                </>
              ) : undefined
            }
          />

          {loaded && Content ? (
            <>
              <div className={guide.compactNavs}>
                <GuideToc items={loaded.toc} variant="compact" />
              </div>
              <ChapterNotesPanel noteKey={`prep/${prep.slug}`} title={prep.title} href={path} />
              <article id="guia-articulo" className={guide.article} aria-labelledby="titulo">
                <GuideArticleBody>
                  <Content components={components} />
                </GuideArticleBody>
                <Colophon flush>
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
                  <ErrorReportLink pagePath={path} pageTitle={`Preparación: ${prep.title}`} />
                </Colophon>
              </article>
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

          <section aria-labelledby="industrias" className={styles.block}>
            <h2 id="industrias" className={styles.blockTitle}>
              Industrias que la usan
            </h2>
            <ul className={styles.uses}>
              {industries.map((i) => (
                <li key={i.slug} className={styles.use}>
                  <IndustryThumb slug={i.slug} />
                  <div className={styles.useText}>
                    <Link href={industryHref(i.slug)} className={styles.useTitle}>
                      {i.title}
                    </Link>
                    {pages
                      .filter((p) => p.industry.slug === i.slug)
                      .map((p) => (
                        <Link
                          key={p.href}
                          href={p.href}
                          className={styles.useChapter}
                          aria-label={`${p.title} (${i.title})`}
                        >
                          {p.title}
                        </Link>
                      ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {hasResources ? (
            <section aria-labelledby="recursos" className={styles.block}>
              <h2 id="recursos" className={styles.blockTitle}>
                Recursos para esta preparación
              </h2>
              <ResourceList prep={prep.slug} showIndustry />
            </section>
          ) : null}

          <Related links={others} title="Otras guías de preparación" />
        </div>
      </ChapterShell>
    </Page>
  );
}
