import Link from "next/link";
import type { ReactNode } from "react";
import { Scene, type SceneKind } from "@/components/art/Scene";
import { Icon } from "@/components/icons";
import { navIcon } from "@/components/nav/nav-icons";
import { Breadcrumbs, type Crumb } from "@/components/nav/Breadcrumbs";
import { Page, PageHeader } from "@/components/ui";
import styles from "./outline.module.css";

export type OutlineSection = { title: string; text: string };
export type OutlineLink = { href: string; label: string; text?: string };

/**
 * The body of an empty page: what the page is for, as plain content. A heading plus one sentence
 * per section it will have, then one or two links that work today. No status badge and no data,
 * so an outline never makes a factual claim (and needs no sources).
 */
export function Outline({
  sections,
  links,
  sectionsTitle = "Qué cubre esta página",
  linksTitle = "Mientras tanto",
  children,
}: {
  sections: readonly OutlineSection[];
  links?: readonly OutlineLink[];
  sectionsTitle?: string;
  linksTitle?: string;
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
      {links?.length ? (
        <section aria-labelledby="outline-links" className={styles.block}>
          <h2 id="outline-links" className={styles.blockTitle}>
            {linksTitle}
          </h2>
          <ul className={styles.links}>
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={styles.link}>
                  <span className={styles.linkIcon}>
                    <Icon name={navIcon(l.href)} size={20} />
                  </span>
                  <span className={styles.linkBody}>
                    <span className={styles.linkLabel}>{l.label}</span>
                    {l.text ? <span className={styles.linkText}>{l.text}</span> : null}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

/** A whole page made of an outline: breadcrumbs, the h1 with the name from the naming table, a lead. */
export function OutlinePage({
  crumbs,
  title,
  eyebrow,
  lead,
  scene = "community",
  ...outline
}: {
  crumbs: readonly Crumb[];
  title: string;
  eyebrow?: string;
  lead: string;
  /** The illustration next to the title. */
  scene?: SceneKind;
} & Parameters<typeof Outline>[0]) {
  return (
    <Page wide>
      <Breadcrumbs items={[...crumbs]} />
      <PageHeader
        aside={<Scene kind={scene} />}
        size="tool"
        eyebrow={eyebrow}
        title={title}
        lead={lead}
      />
      <Outline {...outline} />
    </Page>
  );
}
