import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink, formatDate, Page, ROUTES } from "@/components/ui";
import { Icon } from "@/components/icons";
import { CHAPTER_PHOTOS } from "@/components/guide/chapter-photos";
import { CopyLink } from "@/components/guide/CopyLink";
import { ErrorReportLink } from "@/components/guide/ErrorReportLink";
import { GuideHero } from "@/components/guide/GuideHero";
import { GuideIndex } from "@/components/guide/GuideIndex";
import { readingMinutes } from "@/components/guide/headings";
import { HubProgress } from "@/components/guide/HubProgress";
import { readGuideSource } from "@/components/guide/source";
import { HubCompanies } from "@/components/industries/hub/HubCompanies";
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
  type SectionSlug,
} from "../../../../../content/catalog";
import { COMPANIES_HREF } from "@/lib/companies/data";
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
  photo: CHAPTER_PHOTOS[p.slug as SectionSlug],
});

const sumMinutes = (pages: readonly ChapterPage[], minutesBySlug: Map<string, number>) =>
  pages.reduce((total, p) => total + (minutesBySlug.get(p.slug) ?? 0), 0);

/**
 * One template for every industry (docs/design/product-map-neon.md §3). Five bands, always in
 * this order: header, the chapters, the firms, the shared tools filtered for the industry, and
 * the industry's own exercise.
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
  const phases = [
    { title: "Entender el sector", chapters: phaseUnderstand, start: 1 },
    { title: "Prepararte y aplicar", chapters: phasePrepare, start: phaseUnderstand.length + 1 },
    { title: "Anexos del sector", chapters: annex, start: undefined },
  ];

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
      <section aria-labelledby="secciones" className={`${hub.band} ${hub.bandFirst}`}>
        <h2 id="secciones" className={hub.bandTitle}>
          La guía, en orden
        </h2>
        {phases.map((phase) => (
          <div key={phase.title} className={hub.phase}>
            <div className={hub.phaseHead}>
              <h3 className={hub.phaseTitle}>{phase.title}</h3>
              <span className={hub.phaseMeta}>{sumMinutes(phase.chapters, minutesBySlug)} min</span>
            </div>
            <GuideIndex
              numbered={phase.start != null}
              startNumber={phase.start}
              industrySlug={industry.slug}
              items={phase.chapters.map(toItem(industry, minutesBySlug))}
            />
          </div>
        ))}
      </section>

      {/* Band 3: the firms, linked to their profiles */}
      <section aria-labelledby="empresas" className={hub.band}>
        <div className={hub.bandHead}>
          <h2 id="empresas" className={hub.bandTitle}>
            Empresas de {industry.short ?? industry.title}
          </h2>
          <Link href={`${COMPANIES_HREF}?industria=${industry.slug}`} className={hub.bandLink}>
            Ver todas las fichas
            <Icon name="arrow-right" size={16} />
          </Link>
        </div>
        <HubCompanies slug={industry.slug} />
      </section>

      {/* Band 4: shared tools, filtered for this industry */}
      <section aria-labelledby="herramientas" className={hub.band}>
        <h2 id="herramientas" className={hub.bandTitle}>
          Herramientas para {industry.short ?? industry.title}
        </h2>
        <HubTools industry={industry} />
      </section>

      {/* Band 5: the industry's own exercise */}
      {exercise ? (
        <section aria-labelledby="ejercicio" className={hub.band}>
          <div className={hub.exercise}>
            {CHAPTER_PHOTOS.ejercicio ? (
              <Image
                src={CHAPTER_PHOTOS.ejercicio}
                alt=""
                sizes="(min-width: 48rem) 24rem, 100vw"
                className={hub.exercisePhoto}
              />
            ) : null}
            <div className={hub.exerciseBody}>
              <h2 id="ejercicio" className={hub.bandTitle}>
                Ejercicio sin IA
              </h2>
              <HubExerciseStatus slug={industry.slug} />
              <p className={hub.exerciseText}>{exercise.summary}</p>
              <ButtonLink href={pageHref(industry.slug, exercise.slug)} arrow>
                Hacer ejercicio
              </ButtonLink>
            </div>
          </div>
        </section>
      ) : null}

      <ErrorReportLink pagePath={hubPath} pageTitle={industry.title} />
    </Page>
  );
}
