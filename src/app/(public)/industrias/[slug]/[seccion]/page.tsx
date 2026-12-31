import type { Metadata } from "next";
import { KeyFacts } from "@/components/ui/Block";
import { Page } from "@/components/ui/Page";
import { ROUTES } from "@/components/ui/site-data";
import { Cite, formatDate } from "@/components/ui/Sources";
import { notFound, permanentRedirect } from "next/navigation";
import { GuideArticleBody, guideMdxComponents } from "@/components/guide/article";
import { CHAPTER_PHOTOS } from "@/components/guide/chapter-photos";
import { ChapterEnd } from "@/components/guide/ChapterEnd";
import { ChapterQuickCheck } from "@/components/guide/ChapterQuickCheck";
import { ChapterReadMarker } from "@/components/guide/ChapterReadMarker";
import { ChapterShell } from "@/components/guide/ChapterShell";
import { CitationEnhancer, CitationsToggle } from "@/components/guide/CitationEnhancer";
import { CopyLink } from "@/components/guide/CopyLink";
import { GuideHero } from "@/components/guide/GuideHero";
import { MobileGuideBar } from "@/components/guide/MobileGuideBar";
import { extractHeadings, makeSlugger, readingMinutes } from "@/components/guide/headings";
import { ReadingProgress } from "@/components/guide/ReadingProgress";
import { readGuideSource } from "@/components/guide/source";
import { ChapterNotesPanel, StudyToolbar } from "@/components/guide/StudyToolbar";
import guide from "@/components/guide/guide.module.css";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import { SectionNav } from "@/components/nav/SectionNav";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  getIndustry,
  getPage,
  INDUSTRIES,
  industryHref,
  legacySection,
  legacySectionParams,
  neighbours,
  pageHref,
  related,
  type SectionSlug,
} from "../../../../../../content/catalog";
import { guideFacts } from "../../../../../../content/industrias/facts";
import { isIndexablePath } from "@/lib/seo/indexing";
import { getQuickChecksForChapter } from "@/lib/guide/quick-checks";
import { articleJsonLd, breadcrumbJsonLd, canonicalUrl } from "@/lib/seo/structured-data";
import { citedOn, loadMeta, loadPage } from "../../_lib/content";

type Params = Promise<{ slug: string; seccion: string }>;

export const dynamicParams = false;

/**
 * The ten chapters of every industry, plus the old slugs that now redirect (so they prerender as
 * 308s instead of 404). Anything else 404s.
 */
export function generateStaticParams() {
  return [
    ...INDUSTRIES.flatMap((i) => i.sections.map((p) => ({ slug: i.slug, seccion: p.slug }))),
    ...legacySectionParams(),
  ];
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, seccion } = await params;
  const industry = getIndustry(slug);
  const found = industry && !legacySection(slug, seccion) && getPage(industry, seccion);
  if (!industry || !found) return {};
  const path = pageHref(slug, found.page.slug);
  return {
    title: `${found.page.title} (${industry.title})`,
    description: found.page.summary,
    alternates: { canonical: canonicalUrl(path) },
    ...(isIndexablePath(path) ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function IndustrySection({ params }: { params: Params }) {
  const { slug, seccion } = await params;
  // A chapter that moved (`estrategia`, `caso-practico`) keeps working: 308 to its new home.
  const moved = legacySection(slug, seccion);
  if (moved) permanentRedirect(pageHref(slug, moved));
  const industry = getIndustry(slug);
  const found = industry && getPage(industry, seccion);
  if (!industry || !found) notFound();

  const { page } = found;
  const [mod, { meta, sources }] = await Promise.all([
    loadPage(industry.slug, page.slug),
    loadMeta(industry.slug),
  ]);
  const Content = mod.default;
  const cited = citedOn(industry.slug, page.slug, mod);
  const { prev, next } = neighbours(industry, page.slug);

  // Reading aids are derived from the MDX source; the text itself is never touched.
  const source = readGuideSource(industry.slug, page.slug);
  const toc = extractHeadings(source);
  const minutes = readingMinutes(source);
  // Same slugger rules as `extractHeadings`, applied to the rendered headings in document order,
  // so every table-of-contents link has a target (checked in e2e/guide.spec.ts).
  const slugFor = makeSlugger();
  const components = guideMdxComponents(slugFor);

  const index = industry.sections.findIndex((s) => s.slug === page.slug);
  const where = `${industry.title}, sección ${index + 1} de ${industry.sections.length}`;
  // An outline carries no facts, so it has no review to show.
  const reviewed =
    !mod.outline && meta.reviewer && meta.reviewed_at
      ? { by: meta.reviewer, at: meta.reviewed_at, next: meta.next_review ?? undefined }
      : null;

  const path = pageHref(slug, page.slug);
  const quickChecks = getQuickChecksForChapter(industry.slug, page.slug);

  return (
    <Page wide>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Inicio", path: "/" },
          { name: "Industrias", path: "/industrias" },
          { name: industry.title, path: industryHref(industry.slug) },
          { name: page.title, path },
        ])}
      />
      <JsonLd
        data={articleJsonLd({
          title: `${page.title} (${industry.title})`,
          description: page.summary,
          path,
          dateModified: meta.reviewed_at ?? undefined,
          sectionName: industry.title,
        })}
      />
      <ReadingProgress />
      <ChapterReadMarker industrySlug={industry.slug} chapterSlug={page.slug} />
      {cited.length > 0 ? <CitationEnhancer /> : null}
      <Breadcrumbs
        items={[
          { href: ROUTES.industries, label: "Industrias" },
          { href: industryHref(industry.slug), label: industry.title },
        ]}
      />

      <MobileGuideBar
        industry={{
          slug: industry.slug,
          title: industry.title,
          sections: industry.sections.map(({ slug: sectionSlug, title }) => ({
            slug: sectionSlug,
            title,
          })),
          segments: industry.segments.map(({ slug: segmentSlug, title }) => ({
            slug: segmentSlug,
            title,
          })),
        }}
        current={page.slug}
        toc={toc}
      />

      <ChapterShell className={guide.layout} prevHref={prev?.href} nextHref={next?.href}>
        <SectionNav industry={industry} current={page.slug} toc={toc} variant="rail" />

        <div className={guide.sheet}>
          <GuideHero
            slug={industry.slug}
            variant="section"
            photo={CHAPTER_PHOTOS[page.slug as SectionSlug]}
            eyebrow={where}
            title={page.title}
            titleId="titulo"
            lead={page.summary}
            facts={[
              `${minutes} min de lectura`,
              ...(reviewed
                ? [
                    <>
                      Revisada el <time dateTime={reviewed.at}>{formatDate(reviewed.at)}</time>
                    </>,
                  ]
                : []),
            ]}
            actions={
              <>
                <StudyToolbar
                  noteKey={`${industry.slug}/${page.slug}`}
                  title={`${industry.title}: ${page.title}`}
                  href={path}
                />
                {cited.length > 0 ? <CitationsToggle /> : null}
                <CopyLink variant="quiet" />
              </>
            }
          />

          <ChapterNotesPanel
            noteKey={`${industry.slug}/${page.slug}`}
            title={`${industry.title}: ${page.title}`}
            href={path}
          />

          <article id="guia-articulo" className={guide.article} aria-labelledby="titulo">
            <KeyFacts
              size="lg"
              label="Cifras clave del capítulo"
              items={guideFacts(industry.slug, page.slug).map(({ cite, note, ...fact }) => ({
                ...fact,
                note: (
                  <>
                    {note}
                    <Cite n={cite} />
                  </>
                ),
              }))}
            />
            <GuideArticleBody>
              <Content components={components} />
            </GuideArticleBody>

            {quickChecks.length > 0 ? <ChapterQuickCheck items={quickChecks} /> : null}

            <footer className={guide.articleFoot}>
              <ChapterEnd
                industry={{ slug: industry.slug, title: industry.title }}
                currentSlug={page.slug}
                pagePath={path}
                pageTitle={`${industry.title}: ${page.title}`}
                prev={prev}
                next={next}
                relatedLinks={related(industry, page)}
                sources={sources}
                cited={cited}
                reviewed={reviewed}
              />
            </footer>
          </article>
        </div>
      </ChapterShell>
    </Page>
  );
}
