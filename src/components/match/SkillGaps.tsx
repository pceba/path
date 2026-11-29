import Link from "next/link";
import { EmptyArt } from "@/components/art";
import { EmptyState, formatDate, Tag } from "@/components/ui";
import type { Industry } from "@/lib/generated/Industry";
import { skillGaps, type GapItem } from "@/lib/match/gaps";
import { gapKey, type ResolvedLink } from "@/lib/match/links";
import { SKILLS } from "@/lib/match/skills";
import { INDUSTRY_LABELS } from "@/lib/postings/types";
import styles from "./encaje.module.css";

/**
 * "Qué suele pedirse": for each industry the person marked, the skills its guide says come up,
 * split into "ya la tienes" and "suele pedirse". Not a score and not a filter: the copy never
 * says someone lacks what they need to get in. Each gap says why and links to where to start.
 */
export function SkillGaps({
  industries,
  profile,
  links,
}: {
  industries: Industry[];
  profile: { skills: string[]; languages: string[] };
  links: Record<string, ResolvedLink>;
}) {
  return (
    <section aria-labelledby="encaje-gaps" className={styles.results}>
      <h2 id="encaje-gaps" className={styles.resultsTitle}>
        3. Qué suele pedirse
      </h2>
      <p className={styles.help}>
        Habilidades que describen las guías de cada sector. No es una lista para entrar ni una
        puntuación: sirve para decidir qué practicar primero. Comparamos con lo que escribiste en
        «Habilidades» e «Idiomas».
      </p>
      {industries.length === 0 ? (
        <EmptyState
          compact
          illustration={<EmptyArt kind="postings" />}
          title="Marca un sector para ver qué suele pedirse"
        >
          Elige uno o más en «Sectores que te interesan», arriba, y aquí verás qué habilidades
          aparecen en esa guía y por dónde empezar.
        </EmptyState>
      ) : (
        <div className={styles.gapList}>
          {industries.map((industry, i) => (
            <IndustryGaps
              key={industry}
              industry={industry}
              profile={profile}
              links={links}
              open={i === 0}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function IndustryGaps({
  industry,
  profile,
  links,
  open,
}: {
  industry: Industry;
  profile: { skills: string[]; languages: string[] };
  links: Record<string, ResolvedLink>;
  open: boolean;
}) {
  const gaps = skillGaps(profile, industry);
  if (!gaps) return null;
  const total = gaps.have.length + gaps.missing.length;
  return (
    <details className={styles.gapBlock} open={open}>
      <summary className={styles.gapSummary}>
        <span className={styles.gapName}>{INDUSTRY_LABELS[industry]}</span>
        <span className={styles.gapCount}>
          Ya tienes {gaps.have.length} de {total}
        </span>
        {gaps.status === "provisional" ? <Tag tone="muted">Lista provisional</Tag> : null}
      </summary>
      <div className={styles.gapBody}>
        {gaps.status === "provisional" ? (
          <p className={styles.meta}>
            La guía de este sector aún no está publicada. Esta lista sale de nuestras notas y se
            sustituirá cuando tenga fuentes oficiales.
          </p>
        ) : null}
        {gaps.missing.length ? (
          <ul
            className={styles.gapItems}
            aria-label={`Suele pedirse en ${INDUSTRY_LABELS[industry]}`}
          >
            {gaps.missing.map((item) => (
              <li key={item.name} className={styles.gapItem}>
                <GapRow item={item} link={links[gapKey(industry, item.name)]} />
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.help}>
            Ya tienes escrito todo lo de esta lista. Buen punto de partida.
          </p>
        )}
        {gaps.have.length ? (
          <>
            <h4 className={styles.haveTitle}>Ya lo tienes</h4>
            <ul className={styles.haveList}>
              {gaps.have.map((item) => (
                <li key={item.name}>
                  <Tag tone="success">{item.name}</Tag>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        <p className={styles.meta}>
          Revisado el {formatDate(gaps.reviewed)}. Cada punto enlaza a la página que lo cuenta.
        </p>
      </div>
    </details>
  );
}

function GapRow({ item, link }: { item: GapItem; link: ResolvedLink | undefined }) {
  const source = SKILLS.sources.find((s) => s.id === item.source);
  return (
    <>
      <p className={styles.gapSkill}>
        <strong>{item.name}</strong> <span className={styles.gapKind}>suele pedirse</span>
      </p>
      <p className={styles.gapWhy}>{item.why}</p>
      <p className={styles.gapLinks}>
        {link ? (
          <Link href={link.href}>
            Empezar: {link.label}
            <span className={styles.sr}> ({item.name})</span>
          </Link>
        ) : null}
        {source ? (
          <span className={styles.gapSource}>
            {" "}
            Fuente:{" "}
            {source.href ? <Link href={source.href}>{source.label}</Link> : <>{source.label}</>}
          </span>
        ) : null}
      </p>
    </>
  );
}
