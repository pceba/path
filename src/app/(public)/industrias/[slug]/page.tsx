import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink, formatDate, Page, ROUTES } from "@/components/ui";
import { CopyLink } from "@/components/guide/CopyLink";
import { ErrorReportLink } from "@/components/guide/ErrorReportLink";
import { GuideHero } from "@/components/guide/GuideHero";
import { GuideIndex } from "@/components/guide/GuideIndex";
import { readingMinutes } from "@/components/guide/headings";
import { HubProgress } from "@/components/guide/HubProgress";
import { readGuideSource } from "@/components/guide/source";
import { HubTools } from "@/components/industries/hub/HubTools";
import hub from "@/components/industries/hub/hub.module.css";
import { HubExerciseStatus } from "@/components/study/HubExerciseStatus";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  CHAPTER_GROUPS,
  getIndustry,
  INDUSTRIES,
  industryHref,
  pageHref,
  type Industry,
  type Page as ChapterPage,
} from "../../../../../content/catalog";
import { isIndexablePath } from "@/lib/seo/indexing";
import { breadcrumbJsonLd, canonicalUrl } from "@/lib/seo/structured-data";
import { loadMeta } from "../_lib/meta";
import styles from "@/components/guide/guide.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return INDUSTRIES.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const industry = getIndustry(slug);
  if (!industry) return {};
  const path = industryHref(slug);
  return {
    title: industry.title,
    description: industry.line,
    alternates: { canonical: canonicalUrl(path) },
    ...(isIndexablePath(path) ? {} : { robots: { index: false, follow: true } }),
  };
}

const toItem = (industry: Industry, minutesBySlug: Map<string, number>) => (p: ChapterPage) => ({
  href: pageHref(industry.slug, p.slug),
  title: p.title,
  summary: p.summary,
  minutes: minutesBySlug.get(p.slug),
  chapterSlug: p.slug,
});

const sumMinutes = (pages: readonly ChapterPage[], minutesBySlug: Map<string, number>) =>
  pages.reduce((total, p) => total + (minutesBySlug.get(p.slug) ?? 0), 0);

/**
 * One template for every industry (docs/design/product-map-neon.md §3). Four bands, always in
 * this order: header, the chapters, the shared tools filtered for the industry, and the
 * industry's own exercise.
 */
export default async function IndustryHub({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const industry = getIndustry(slug);
  if (!industry) notFound();

  const { meta, sources } = await loadMeta(industry.slug);
  const chapter = (chapterSlug: string) => industry.sections.find((s) => s.slug === chapterSlug);
  const guide = CHAPTER_GROUPS.guide.flatMap((s) => chapter(s) ?? []);
  const phaseUnderstand = guide.slice(0, 4);
  const phasePrepare = guide.slice(4);
  const annex = CHAPTER_GROUPS.annex.flatMap((s) => chapter(s) ?? []);
  const exercise = chapter(CHAPTER_GROUPS.exercise);
  const start = chapter(industry.startHere ?? "") ?? guide[0];
  const hubPath = industryHref(slug);

  const minutesBySlug = new Map(
    industry.sections.map((p) => [p.slug, readingMinutes(readGuideSource(industry.slug, p.slug))]),
  );
  const totalMinutes = sumMinutes(industry.sections, minutesBySlug);
  const phaseUnderstandMinutes = sumMinutes(phaseUnderstand, minutesBySlug);
  const phasePrepareMinutes = sumMinutes(phasePrepare, minutesBySlug);
  const annexMinutes = sumMinutes(annex, minutesBySlug);

  const progressChapters = industry.sections.map((p) => ({
    slug: p.slug,
    title: p.title,
    href: pageHref(industry.slug, p.slug),
  }));

  return (
    <Page wide>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Inicio", path: "/" },
          { name: "Industrias", path: "/industrias" },
          { name: industry.title, path: hubPath },
        ])}
      />
      <Breadcrumbs
        items={[
          { href: ROUTES.home, label: "Inicio" },
          { href: ROUTES.industries, label: "Industrias" },
          { href: hubPath, label: industry.title },
        ]}
      />

      {/* Band 1: header */}
      <GuideHero
        slug={industry.slug}
        eyebrow="Industria"
        title={industry.title}
        lead={industry.line}
        facts={[
          `${industry.sections.length} capítulos`,
          `${totalMinutes} min en total`,
          `${sources.length} ${sources.length === 1 ? "fuente" : "fuentes"}`,
          ...(meta.reviewed_at
            ? [
                <>
                  Revisada el{" "}
                  <time dateTime={meta.reviewed_at}>{formatDate(meta.reviewed_at)}</time>
                </>,
              ]
            : []),
          ...(meta.next_review
            ? [
                <>
                  Próxima revisión{" "}
                  <time dateTime={meta.next_review}>{formatDate(meta.next_review)}</time>
                </>,
              ]
            : []),
        ]}
        actions={
          <>
            {start ? (
              <ButtonLink href={pageHref(industry.slug, start.slug)} arrow>
                Empieza por «{start.title}»
              </ButtonLink>
            ) : null}
            <CopyLink />
          </>
        }
      />

      {!isIndexablePath(`/industrias/${industry.slug}`) ? (
        <p className={styles.hubMeta}>
          Guía en preparación: estos capítulos aún no tienen revisión profesional.
        </p>
      ) : null}

      <HubProgress industrySlug={industry.slug} chapters={progressChapters} />

      {/* Band 2: the chapters, in order */}
      <section aria-labelledby="secciones" className={`${styles.block} ${styles.blockFirst}`}>
        <h2 id="secciones" className={styles.blockTitle}>
          La guía, en orden
        </h2>
        <div className={styles.blockBody}>
          <div className={`${hub.phaseHead} ${hub.phaseHeadFirst}`}>
            <h3 className={hub.phaseTitle}>Entender el sector</h3>
            <span className={hub.phaseMeta}>{phaseUnderstandMinutes} min</span>
          </div>
          <GuideIndex
            numbered
            startNumber={1}
            industrySlug={industry.slug}
            items={phaseUnderstand.map(toItem(industry, minutesBySlug))}
          />

          <div className={hub.phaseHead}>
            <h3 className={hub.phaseTitle}>Prepararte y aplicar</h3>
            <span className={hub.phaseMeta}>{phasePrepareMinutes} min</span>
          </div>
          <GuideIndex
            numbered
            startNumber={phaseUnderstand.length + 1}
            industrySlug={industry.slug}
            items={phasePrepare.map(toItem(industry, minutesBySlug))}
          />

          <div className={hub.phaseHead}>
            <h3 className={hub.phaseTitle}>Anexos del sector</h3>
            <span className={hub.phaseMeta}>{annexMinutes} min</span>
          </div>
          <GuideIndex
            industrySlug={industry.slug}
            items={annex.map(toItem(industry, minutesBySlug))}
          />
        </div>
      </section>

      {/* Band 3: shared tools, filtered for this industry */}
      <section aria-labelledby="herramientas" className={styles.block}>
        <h2 id="herramientas" className={styles.blockTitle}>
          Herramientas para {industry.short ?? industry.title}
        </h2>
        <div className={styles.blockBody}>
          <HubTools industry={industry} />
        </div>
      </section>

      {/* Band 4: the industry's own exercise */}
      {exercise ? (
        <section aria-labelledby="ejercicio" className={styles.block}>
          <h2 id="ejercicio" className={styles.blockTitle}>
            Ejercicio sin IA
          </h2>
          <div className={`${styles.blockBody} ${hub.exercise}`}>
            <HubExerciseStatus slug={industry.slug} />
            <p className={hub.exerciseText}>{exercise.summary}</p>
            <ButtonLink href={pageHref(industry.slug, exercise.slug)} arrow>
              Hacer ejercicio
            </ButtonLink>
          </div>
        </section>
      ) : null}

      <ErrorReportLink pagePath={hubPath} pageTitle={industry.title} />
    </Page>
  );
}
