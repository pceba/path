import type { IndustrySlug } from "../../../content/catalog";
import { CoverSvg, type CoverPalette } from "../art/CoverSvg";
import type { CoverRole, CoverSize } from "../art/cover";
import styles from "./cover-art.module.css";

/**
 * Cover art for an industry: a deterministic SVG (see `art/cover.ts`), no images, no stock.
 * Colours come from tokens through classes, so it follows light and dark mode.
 * `size` picks the level of detail: hero (full), card (no grid or minor shapes), thumb (key
 * shapes only, bolder strokes). Purely decorative: `aria-hidden`.
 */
const FILL: Record<CoverRole, string | undefined> = {
  ink: styles.fInk,
  inkSoft: styles.fInkSoft,
  mid: styles.fMid,
  soft: styles.fSoft,
  surface: styles.fSurface,
  accent: styles.fAccent,
  accentSoft: styles.fAccentSoft,
  edge: styles.fEdge,
  grid: styles.fGrid,
};
const STROKE: Record<CoverRole, string | undefined> = {
  ink: styles.sInk,
  inkSoft: styles.sInkSoft,
  mid: styles.sMid,
  soft: styles.sSoft,
  surface: styles.sSurface,
  accent: styles.sAccent,
  accentSoft: styles.sAccentSoft,
  edge: styles.sEdge,
  grid: styles.sGrid,
};

const TOKENS: CoverPalette = {
  fill: (role) => ({ className: FILL[role], fill: undefined }),
  stroke: (role) => ({ className: STROKE[role] }),
};

export function CoverArt({
  slug,
  size = "hero",
  className,
}: {
  slug: IndustrySlug;
  size?: CoverSize;
  className?: string;
}) {
  return (
    <CoverSvg
      slug={slug}
      size={size}
      palette={TOKENS}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      data-cover={slug}
      data-size={size}
      className={`${styles.art} ${className ?? ""}`.trim()}
    />
  );
}
