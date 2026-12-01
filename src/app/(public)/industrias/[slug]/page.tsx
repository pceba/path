import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ButtonLink, formatDate, Page, ROUTES, RouteDivider } from "@/components/ui";
import { CopyLink } from "@/components/guide/CopyLink";
import { GuideHero } from "@/components/guide/GuideHero";
import { GuideIndex } from "@/components/guide/GuideIndex";
import { HubTools } from "@/components/industries/hub/HubTools";
import hub from "@/components/industries/hub/hub.module.css";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import {
  CHAPTER_GROUPS,
  getIndustry,
  INDUSTRIES,
  pageHref,
  type Industry,
  type Page as ChapterPage,
} from "../../../../../content/catalog";
import { loadMeta } from "../_lib/content";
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
  const industry = getIndustry((await params).slug);
  return industry ? { title: industry.title, description: industry.line } : {};
}

const toItem = (industry: Industry) => (p: ChapterPage) => ({
  href: pageHref(industry.slug, p.slug),
  title: p.title,
  summary: p.summary,
});

/**
 * One template for the six industries (docs/design/product-map-neon.md §3). Four bands, always in
 * this order: header, the chapters, the shared tools filtered for the industry, and the
 * industry's own exercise.
 */
export default async function IndustryHub({ params }: { params: Promise<{ slug: string }> }) {
  const industry = getIndustry((await params).slug);
  if (!industry) notFound();

  const { meta, sources } = await loadMeta(industry.slug);
  const chapter = (slug: string) => industry.sections.find((s) => s.slug === slug);
  const guide = CHAPTER_GROUPS.guide.flatMap((s) => chapter(s) ?? []);
  const annex = CHAPTER_GROUPS.annex.flatMap((s) => chapter(s) ?? []);
  const exercise = chapter(CHAPTER_GROUPS.exercise);
  const start = chapter(industry.startHere ?? "") ?? guide[0];

  return (
    <Page wide>
      <Breadcrumbs
        items={[
          { href: ROUTES.home, label: "Inicio" },
          { href: ROUTES.industries, label: "Industrias" },
          { href: `/industrias/${industry.slug}`, label: industry.title },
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

      <RouteDivider tone="accent" dot="end" />

      {/* Band 2: the chapters, in order */}
      <section aria-labelledby="secciones" className={styles.block}>
        <h2 id="secciones" className={styles.blockTitle}>
          La guía, en orden
        </h2>
        <div className={styles.blockBody}>
          <GuideIndex numbered items={guide.map(toItem(industry))} />
          <h3 className={hub.annexTitle}>Anexos del sector</h3>
          <GuideIndex items={annex.map(toItem(industry))} />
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
            <p className={hub.exerciseText}>{exercise.summary}</p>
            <ButtonLink href={pageHref(industry.slug, exercise.slug)} arrow>
              Hacer ejercicio
            </ButtonLink>
          </div>
        </section>
      ) : null}
    </Page>
  );
}
