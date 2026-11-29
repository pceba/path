import { CoverSvg, type CoverPalette, type Paint } from "@/components/art/CoverSvg";
import type { CoverRole } from "@/components/art/cover";
import { OG_SIZE } from "@/components/ui/og-template";
import type { IndustrySlug } from "../../../../../content/catalog";

/**
 * Light share card for the guides. Satori cannot read CSS variables, so these are the light-theme
 * values of `src/styles/tokens.css` (mixes computed by hand, like `OG_COLORS` for the dark card).
 * A guide reads as a document, so it gets the paper look; the tools keep the dark card.
 */
const L = {
  bg: "#eceef1",
  surface: "#f6f7f9",
  text: "#171c24",
  body: "#2c3440",
  muted: "#55606e",
  border: "#dde1e6",
  rule: "#c3c9d1",
  accent: "#3550b0",
};

const COLORS: Record<CoverRole, string> = {
  ink: L.text,
  inkSoft: "#575b62", // text 70% over bg
  mid: L.rule,
  soft: L.bg,
  surface: L.surface,
  accent: L.accent,
  accentSoft: L.accent, // drawn at low opacity
  edge: "#979a9f", // text 40% over bg
  grid: L.border,
};

const fill = (role: CoverRole): Paint => ({
  fill: COLORS[role],
  fillOpacity: role === "accentSoft" ? 0.14 : undefined,
});
const stroke = (role: CoverRole): Paint => ({ stroke: COLORS[role] });
const PALETTE: CoverPalette = { fill, stroke };

const ART_W = 448;
const ART_H = 280;

function Symbol({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48">
      <rect width="48" height="48" rx="11" fill={L.text} />
      <path
        d="M14 34 V24 H34 V14"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="14" cy="34" r="3" fill="#8A929C" />
      <circle cx="34" cy="14" r="4" fill="#FFFFFF" />
    </svg>
  );
}

export const OG_LIGHT_SIZE = OG_SIZE;

export function OgLightCard({
  title,
  kicker,
  siteName,
  industry,
}: {
  title: string;
  kicker: string;
  siteName: string;
  industry: IndustrySlug;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: L.bg,
        color: L.text,
        padding: 72,
        fontFamily: "sans-serif",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 72,
          right: 72,
          width: ART_W,
          height: ART_H,
          display: "flex",
          overflow: "hidden",
          borderRadius: 20,
          border: `2px solid ${L.rule}`,
          background: L.surface,
        }}
      >
        <CoverSvg
          slug={industry}
          palette={PALETTE}
          width={ART_W}
          height={ART_H}
          preserveAspectRatio="xMidYMid slice"
        />
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 26,
          letterSpacing: 3,
          color: L.muted,
          textTransform: "uppercase",
        }}
      >
        {kicker}
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 64,
          maxWidth: 620,
          fontWeight: 700,
          lineHeight: 1.08,
          letterSpacing: -2,
          color: L.body,
        }}
      >
        {title}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          fontSize: 56,
          fontWeight: 700,
          letterSpacing: -2.5,
          borderTop: `2px solid ${L.rule}`,
          paddingTop: 28,
        }}
      >
        <Symbol size={72} />
        {siteName.toLowerCase()}
      </div>
    </div>
  );
}
