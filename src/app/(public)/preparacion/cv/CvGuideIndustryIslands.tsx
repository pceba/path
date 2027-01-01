"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { withIndustry } from "@/components/industries/hub/tools";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { ButtonLink } from "@/components/ui/Button";
import { ROUTES } from "@/components/ui/site-data";
import { Tag } from "@/components/ui/Tag";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import { resolveIndustryMeta, type IndustrySlug } from "../../../../../content/catalog-meta";
import styles from "./cv.module.css";

export interface CvGuideSectorCardItem {
  readonly sector: string;
  readonly focus: string;
  readonly href: string;
  readonly linkLabel: string;
  readonly slugs: readonly IndustrySlug[];
  readonly points: readonly string[];
}

/**
 * Static fallback for the `/preparacion/cv` header CTAs so the initial static HTML
 * includes both default links without a loading skeleton.
 */
export function CvGuideHeaderActionsFallback({
  cvReviewHref = ROUTES.cvReview,
  fitHref = ROUTES.fit,
}: {
  cvReviewHref?: string;
  fitHref?: string;
}) {
  return (
    <>
      <ButtonLink href={cvReviewHref} variant="primary" arrow>
        Revisar CV con IA
      </ButtonLink>
      <ButtonLink href={fitHref} variant="secondary">
        Comprobar encaje
      </ButtonLink>
    </>
  );
}

/**
 * Reads `?industria=` inside a `<Suspense>` boundary to forward the active sector
 * to the CV review and fit-check header CTAs while keeping `/preparacion/cv` static.
 */
export function CvGuideHeaderActions() {
  const searchParams = useSearchParams();
  const activeIndustry = resolveIndustryMeta(searchParams.get("industria") ?? undefined);
  const cvReviewHref = activeIndustry
    ? withIndustry(ROUTES.cvReview, activeIndustry.slug)
    : ROUTES.cvReview;
  const fitHref = activeIndustry ? withIndustry(ROUTES.fit, activeIndustry.slug) : ROUTES.fit;

  return <CvGuideHeaderActionsFallback cvReviewHref={cvReviewHref} fitHref={fitHref} />;
}

/**
 * Displays the optional `?industria=` sector banner on `/preparacion/cv` inside a
 * `<Suspense fallback={null}>` boundary so the page stays statically prerendered.
 */
export function CvGuideSectorBanner({ matchingSlugs }: { matchingSlugs: readonly IndustrySlug[] }) {
  const searchParams = useSearchParams();
  const activeIndustry = resolveIndustryMeta(searchParams.get("industria") ?? undefined);

  if (!activeIndustry) return null;

  const hasMatchingSectorCard = matchingSlugs.includes(activeIndustry.slug);

  return (
    <div className={styles.sectorBanner} role="region" aria-label="Sector activo">
      <p className={styles.sectorBannerText}>
        Viendo la guía enfocada en <strong>{activeIndustry.title}</strong>. La revisión con IA y
        Encaje abrirán con este sector.
      </p>
      <div className={styles.sectorBannerLinks}>
        {hasMatchingSectorCard ? (
          <a href="#que-cambia-segun-el-sector" className={styles.sectorBannerLink}>
            Ver consejos de {activeIndustry.title}
          </a>
        ) : null}
        <Link href={ROUTES.cvBlock} className={styles.sectorBannerClear}>
          Quitar filtro de sector
        </Link>
      </div>
    </div>
  );
}

/**
 * Renders the sector-differences card grid. Used both as the static `<Suspense>`
 * fallback (unfiltered) and by `CvGuideSectorCards` with an optional `activeSlug`.
 */
export function CvGuideSectorCardsList({
  items,
  activeSlug,
}: {
  items: readonly CvGuideSectorCardItem[];
  activeSlug?: IndustrySlug;
}) {
  return (
    <ul className={styles.sectorGrid}>
      {items.map((item) => {
        const active = activeSlug !== undefined && item.slugs.includes(activeSlug);
        return (
          <li
            key={item.sector}
            className={
              active ? `${styles.sectorItem} ${styles.sectorCardActive}` : styles.sectorItem
            }
            data-active={active ? "true" : undefined}
          >
            <div className={styles.sectorHead}>
              <div className={styles.sectorTitleRow}>
                <h3 className={styles.cardTitle}>{item.sector}</h3>
                {active ? (
                  <Tag tone="accent" variant="solid">
                    Tu sector
                  </Tag>
                ) : null}
              </div>
              <p className={styles.sectorFocus}>{item.focus}</p>
            </div>

            <ul className={styles.bulletList}>
              {item.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>

            <Link href={item.href} className={styles.sectorLink}>
              <span>{item.linkLabel}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Reads `?industria=` inside a `<Suspense>` boundary to highlight the matching
 * sector card after hydration while keeping full static HTML in the initial response.
 */
export function CvGuideSectorCards({ items }: { items: readonly CvGuideSectorCardItem[] }) {
  const searchParams = useSearchParams();
  const activeIndustry = resolveIndustryMeta(searchParams.get("industria") ?? undefined);

  return <CvGuideSectorCardsList items={items} activeSlug={activeIndustry?.slug} />;
}

/**
 * Reads `?industria=` inside a `<Suspense>` boundary to preserve the active sector
 * in the bottom NextStepBand CTAs while keeping `/preparacion/cv` statically prerendered.
 */
export function CvGuideNextStepBand() {
  const searchParams = useSearchParams();
  const activeIndustry = resolveIndustryMeta(searchParams.get("industria") ?? undefined);
  const cvReviewHref = activeIndustry
    ? withIndustry(ROUTES.cvReview, activeIndustry.slug)
    : ROUTES.cvReview;
  const fitHref = activeIndustry ? withIndustry(ROUTES.fit, activeIndustry.slug) : ROUTES.fit;

  return (
    <NextStepBand
      actions={[
        { ...NEXT_STEP_ACTIONS.cvReview, href: cvReviewHref },
        { ...NEXT_STEP_ACTIONS.fit, href: fitHref },
      ]}
    />
  );
}
