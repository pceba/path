import type { ReactNode } from "react";
import { Scene, type SceneKind } from "@/components/art/Scene";
import type { Crumb } from "@/components/nav/Breadcrumbs";
import { Notice, Page, PageHeader, Tag } from "@/components/ui";
import styles from "./outline.module.css";

type OutlineSection = { title: string; text: string };

const DEFAULT_STATUS_LABEL = "En construcción";
const DEFAULT_STATUS_NOTICE =
  "Esta sección está en construcción. Todavía no está activa; abajo puedes ver qué incluirá cuando esté lista.";

/**
 * The body of an unbuilt page: an explicit "En construcción" status disclosure (muted mono Tag +
 * static Notice with `live={false}`) followed by a compact hairline list of planned sections.
 * An outline makes no factual claim (and needs no sources); replace it once real data ships.
 */
export function Outline({
  sections,
  sectionsTitle = "Qué incluirá esta página",
  statusLabel = DEFAULT_STATUS_LABEL,
  statusNotice = DEFAULT_STATUS_NOTICE,
  showStatus = true,
  children,
}: {
  sections: readonly OutlineSection[];
  sectionsTitle?: string;
  /** Short muted badge shown when `showStatus` is true. */
  statusLabel?: string;
  /** Static notice text explaining that the feature is not live yet. */
  statusNotice?: string;
  /** Show the status Tag and static Notice above the planned section list. Defaults to true. */
  showStatus?: boolean;
  /** Extra notes under the sections (age rule, data rule). Phrasing or flow content. */
  children?: ReactNode;
}) {
  return (
    <div className={styles.outline}>
      {showStatus ? (
        <div className={styles.status}>
          <Tag tone="muted" variant="mono">
            {statusLabel}
          </Tag>
          <Notice live={false}>{statusNotice}</Notice>
        </div>
      ) : null}
      <section aria-labelledby="outline-sections" className={styles.block}>
        <h2 id="outline-sections" className={styles.blockTitle}>
          {sectionsTitle}
        </h2>
        <ul className={styles.sections}>
          {sections.map((s) => (
            <li key={s.title} className={styles.section}>
              <h3 className={styles.sectionTitle}>{s.title}</h3>
              <p className={styles.sectionText}>{s.text}</p>
            </li>
          ))}
        </ul>
      </section>
      {children}
    </div>
  );
}

/**
 * A whole unbuilt page: breadcrumbs, h1 from the naming table, future-tense lead, optional
 * working-alternative actions, an explicit "En construcción" status disclosure, and a compact
 * hairline list of planned sections.
 */
export function OutlinePage({
  trail,
  title,
  lead,
  actions,
  scene = "community",
  statusLabel = DEFAULT_STATUS_LABEL,
  statusNotice = DEFAULT_STATUS_NOTICE,
  ...outline
}: {
  trail: readonly Crumb[];
  title: string;
  lead: string;
  /** Working-alternative links shown immediately under the lead. */
  actions?: ReactNode;
  /** The illustration next to the title. */
  scene?: SceneKind;
} & Omit<Parameters<typeof Outline>[0], "showStatus">) {
  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind={scene} />}
        trail={trail}
        title={title}
        lead={lead}
        actions={actions}
      >
        <div className={styles.status}>
          <Tag tone="muted" variant="mono">
            {statusLabel}
          </Tag>
          <Notice live={false}>{statusNotice}</Notice>
        </div>
      </PageHeader>
      <Outline {...outline} showStatus={false} />
    </Page>
  );
}
