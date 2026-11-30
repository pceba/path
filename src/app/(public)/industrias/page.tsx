import type { Metadata } from "next";
import { ButtonLink, Eyebrow, Page, PageHeader, Reveal } from "@/components/ui";
import { CompareButton } from "@/components/compare/CompareButton";
import { CompareView } from "@/components/compare/CompareView";
import { RouteBreak } from "@/components/guide/RouteBreak";
import { IndustryCard } from "@/components/marketing/IndustryCard";
import { IndustryFilter } from "@/components/marketing/IndustryFilter";
import { INDUSTRY_NOTES } from "@/components/home/industries/notes";
import { INDUSTRIES, PREP_GUIDES } from "../../../../content/catalog";
import styles from "./hub.module.css";

export const metadata: Metadata = {
  title: "Industrias",
  description: "Las seis industrias de la guía, en una línea cada una, y cómo se relacionan.",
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
  // Guides that exist come first.
  const ordered = [...INDUSTRIES].sort(
    (a, b) => Number(b.status === "live") - Number(a.status === "live"),
  );
  const items = ordered.map((i) => {
    const near = sharedWith(i.slug);
    const { photo, extra } = INDUSTRY_NOTES[i.slug];
    return {
      slug: i.slug,
      status: i.status,
      card: (
        <div className={styles.cardWrap}>
          <IndustryCard
            industry={i}
            photo={photo}
            note={near.length ? `Comparte preparación con ${near.join(", ")}.` : extra}
          />
          <CompareButton slug={i.slug} title={i.title} />
        </div>
      ),
    };
  });

  return (
    <Page wide>
      <PageHeader
        size="hero"
        eyebrow="El mapa"
        title="Seis industrias, cada una con su guía."
        lead="Las que tienen sello «En preparación» solo muestran lo que ya podemos citar. Las demás tienen guía completa, con fuentes y fecha de revisión."
      />
      <Reveal>
        <section aria-label="Industrias" className={styles.block}>
          <IndustryFilter items={items} />
        </section>
      </Reveal>
      <RouteBreak />
      <section aria-labelledby="comparar-titulo" className={styles.compare}>
        <header className={styles.compareHead}>
          <Eyebrow>Comparar</Eyebrow>
          <h2 id="comparar-titulo" className={styles.compareTitle}>
            Dos o tres industrias, lado a lado.
          </h2>
          <p className={styles.lead}>
            Elige las que te interesen. Cada dato enlaza a la página de la guía que lo cita.
          </p>
        </header>
        <CompareView />
        <div className={styles.quizCta}>
          <p>¿No sabes cuál?</p>
          <ButtonLink href="/diagnostico" variant="secondary">
            Haz el test
          </ButtonLink>
        </div>
      </section>
    </Page>
  );
}
