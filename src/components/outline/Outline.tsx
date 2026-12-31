import type { ReactNode } from "react";
import { Scene, type SceneKind } from "@/components/art/Scene";
import type { Crumb } from "@/components/nav/Breadcrumbs";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import styles from "./outline.module.css";

type OutlineSection = { title: string; text: string };

/**
 * The body of an empty page: what the page is for, as plain content. A heading plus one sentence
 * per section it will have. What to do meanwhile is the "Siguiente paso" band under every page, not a
 * second list of links here. No status badge and no data, so an outline never makes a factual claim
 * (and needs no sources).
 */
export function Outline({
  sections,
  sectionsTitle = "Qué cubre esta página",
  children,
}: {
  sections: readonly OutlineSection[];
  sectionsTitle?: string;
  /** Extra notes under the sections (age rule, data rule). Phrasing or flow content. */
  children?: ReactNode;
}) {
  return (
    <div className={styles.outline}>
      <section aria-labelledby="outline-sections" className={styles.block}>
        <h2 id="outline-sections" className={styles.blockTitle}>
          {sectionsTitle}
        </h2>
        <ol className={styles.sections}>
          {sections.map((s) => (
            <li key={s.title} className={styles.section}>
              <h3 className={styles.sectionTitle}>{s.title}</h3>
              <p className={styles.sectionText}>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
      {children}
    </div>
  );
}

/** A whole page made of an outline: the trail, the h1 with the name from the naming table, a lead. */
export function OutlinePage({
  trail,
  title,
  lead,
  scene = "community",
  ...outline
}: {
  trail: readonly Crumb[];
  title: string;
  lead: string;
  /** The illustration next to the title. */
  scene?: SceneKind;
} & Parameters<typeof Outline>[0]) {
  return (
    <Page wide>
      <PageHeader aside={<Scene kind={scene} />} trail={trail} title={title} lead={lead} />
      <Outline {...outline} />
    </Page>
  );
}
