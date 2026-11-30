import type { CoverRole } from "./cover";
import type { CoverPalette, Paint } from "./CoverSvg";

/**
 * Literal palette for OG images. Satori cannot read CSS variables or `color-mix()`, so these are
 * the dark-theme token values from `tokens.css`, with the mixes computed by hand.
 */
export const OG_COLORS: Record<CoverRole, string> = {
  ink: "#e8ebe5",
  inkSoft: "#a7aaa5", // text 70% over bg
  mid: "#39433e", // --color-rule
  soft: "#0e1211", // --color-bg
  surface: "#161b19", // --color-surface
  accent: "#6cc0b5", // --color-accent (dark)
  accentSoft: "#6cc0b5", // drawn at low opacity, see ogFill
  edge: "#656966", // text 40% over bg
  grid: "#28302c", // --color-border
};

const ogFill = (role: CoverRole): Paint => ({
  fill: OG_COLORS[role],
  fillOpacity: role === "accentSoft" ? 0.14 : undefined,
});
const ogStroke = (role: CoverRole): Paint => ({ stroke: OG_COLORS[role] });

export const OG_PALETTE: CoverPalette = { fill: ogFill, stroke: ogStroke };
