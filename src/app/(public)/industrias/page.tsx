import type { Metadata } from "next";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Reveal } from "@/components/ui/Reveal";
import { CompareButton } from "@/components/compare/CompareButton";
import { LazyCompareView } from "@/components/compare/LazyCompareView";
import { IndustryCard } from "@/components/marketing/IndustryCard";
import { IndustryProgressBadge } from "@/components/study/IndustryProgressBadge";
import { ResumeStudyBanner } from "@/components/study/ResumeStudyBanner";
import { INDUSTRY_NOTES } from "@/components/home/industries/notes";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import { INDUSTRIES, PREP_GUIDES } from "../../../../content/catalog";
import styles from "./hub.module.css";

export const metadata: Metadata = {
  title: "Industrias",
  description: "Las industrias, en una línea cada una, cómo se relacionan y cómo se comparan.",
};

/** Industries that share preparation guides with `slug`, to explain how the map connects. */
function sharedWith(slug: string): string[] {
  const names = new Set<string>();
  for (const g of PREP_GUIDES) {
    if (!g.industries.some((s) => s === slug)) continue;
    // Guides that apply to every industry say nothing about proximity: skip them.
    if (g.industries.length === INDUSTRIES.length) continue;
    for (const other of g.industries) {
      if (other !== slug) names.add(INDUSTRIES.find((i) => i.slug === other)?.title ?? other);
    }
  }
  return [...names];
}

export default function IndustriesPage() {
  // Industries with cited chapters first; the sort is stable, so the catalogue order holds inside
  // each group. No label tells them apart: every industry has the same hub and ten chapters.
  const ordered = [...INDUSTRIES].sort(
    (a, b) => Number(b.status === "live") - Number(a.status === "live"),
  );
  const items = ordered.map((i) => {
    const near = sharedWith(i.slug);
    const { photo, extra } = INDUSTRY_NOTES[i.slug];
    return {
      slug: i.slug,
      card: (
        <IndustryCard
          industry={i}
          photo={photo}
          note={near.length ? `Comparte preparación con ${near.join(", ")}.` : extra}
          actions={
            <>
              <IndustryProgressBadge slug={i.slug} totalCount={i.sections.length} />
              <CompareButton slug={i.slug} title={i.title} />
            </>
          }
        />
      ),
    };
  });

  return (
    <>
      <Page wide>
        <PageHeader
          eyebrow="El mapa"
          title="Las industrias, paso a paso"
          lead="Cada industria tiene su propia página con los mismos diez capítulos, en el mismo orden, para que puedas compararlas."
        />
        <ResumeStudyBanner />
        <Reveal>
          <section aria-label="Industrias" className={styles.block}>
            <ul className={styles.grid}>
              {items.map((i) => (
                <li key={i.slug}>{i.card}</li>
              ))}
            </ul>
          </section>
        </Reveal>
        <section aria-labelledby="comparar-titulo" className={styles.compare}>
          <header className={styles.compareHead}>
            <h2 id="comparar-titulo" className={styles.compareTitle}>
              Compara dos o tres industrias
            </h2>
            <p className={styles.lead}>
              Elige las que te interesen. Cada dato enlaza a la página de la guía que lo cita.
            </p>
          </header>
          <LazyCompareView />
        </section>
      </Page>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.diagnostic, NEXT_STEP_ACTIONS.fit]} />
    </>
  );
}
