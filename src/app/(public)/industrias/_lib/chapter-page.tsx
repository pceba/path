import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { KeyFacts } from "@/components/ui/Block";
import { Page } from "@/components/ui/Page";
import { ROUTES } from "@/components/ui/site-data";
import { Cite, formatDate } from "@/components/ui/Sources";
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
  industryHref,
  legacySection,
  legacySectionParams,
  neighbours,
  pageHref,
  related,
  type IndustrySlug,
  type SectionSlug,
} from "../../../../../content/catalog";
import { guideFacts } from "../../../../../content/industrias/facts";
import { isIndexablePath } from "@/lib/seo/indexing";
import { getQuickChecksForChapter } from "@/lib/guide/quick-checks";
import { articleJsonLd, breadcrumbJsonLd, canonicalUrl } from "@/lib/seo/structured-data";
import { citedOn, loadMeta, type MdxModule } from "./content";

export type ChapterLoader = (section: SectionSlug) => Promise<MdxModule>;

/**
 * The ten chapters of one industry, plus any legacy slugs for that industry so they prerender as
 * 308 redirects instead of 404.
 */
export function generateIndustrySectionParams(industrySlug: IndustrySlug): { seccion: string }[] {
  const industry = getIndustry(industrySlug);
  if (!industry) return [];
  return [
    ...industry.sections.map((p) => ({ seccion: p.slug })),
    ...legacySectionParams()
      .filter((p) => p.slug === industrySlug)
      .map(({ seccion }) => ({ seccion })),
  ];
}

export async function generateIndustrySectionMetadata(
  industrySlug: IndustrySlug,
  seccion: string,
): Promise<Metadata> {
  const industry = getIndustry(industrySlug);
  const found = industry && !legacySection(industrySlug, seccion) && getPage(industry, seccion);
  if (!industry || !found) return {};
  const path = pageHref(industrySlug, found.page.slug);
  return {
    title: `${found.page.title} (${industry.title})`,
    description: found.page.summary,
    alternates: { canonical: canonicalUrl(path) },
    ...(isIndexablePath(path) ? {} : { robots: { index: false, follow: true } }),
  };
}

export async function renderIndustrySection(
  industrySlug: IndustrySlug,
  seccion: string,
  loadChapter: ChapterLoader,
) {
  // A chapter that moved (`estrategia`, `caso-practico`) keeps working: 308 to its new home.
  const moved = legacySection(industrySlug, seccion);
  if (moved) permanentRedirect(pageHref(industrySlug, moved));
  const industry = getIndustry(industrySlug);
  const found = industry && getPage(industry, seccion);
  if (!industry || !found) notFound();

  const { page } = found;
  const [mod, { meta, sources }] = await Promise.all([
    loadChapter(page.slug as SectionSlug),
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

  const path = pageHref(industrySlug, page.slug);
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
