import type { CoverRole } from "./cover";
import type { CoverPalette, Paint } from "./CoverSvg";

/**
 * Literal palette for OG images. Satori cannot read CSS variables or `color-mix()`, so these are
 * the dark-theme token values from `tokens.css`, with the mixes computed by hand.
 */
export const OG_COLORS: Record<CoverRole, string> = {
  ink: "#eceef1",
  inkSoft: "#a9abae", // text 70% over bg
  mid: "#3d4652", // --color-rule
  soft: "#0b0d10", // --color-bg
  surface: "#14181e", // --color-surface
  accent: "#7d93e8", // --color-accent (dark)
  accentSoft: "#7d93e8", // drawn at low opacity, see ogFill
  edge: "#65676a", // text 40% over bg
  grid: "#2c333d", // --color-border
};

const ogFill = (role: CoverRole): Paint => ({
  fill: OG_COLORS[role],
  fillOpacity: role === "accentSoft" ? 0.14 : undefined,
});
const ogStroke = (role: CoverRole): Paint => ({ stroke: OG_COLORS[role] });

export const OG_PALETTE: CoverPalette = { fill: ogFill, stroke: ogStroke };
