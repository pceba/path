import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { IndustrySlug } from "../../../content/catalog";
import { CoverSvg, ToolCoverSvg } from "../art/CoverSvg";
import { OG_COLORS, OG_PALETTE } from "../art/palettes";
import type { IconName } from "../icons";
import { RoseShapes } from "./rose";

/**
 * Share-card template (1200x630) for LinkedIn/TikTok/WhatsApp previews, rendered by next/og.
 * Satori cannot read CSS variables, so the ink-card token values are mirrored here. The optional
 * art panel reuses the cover generator (`components/art`) with the literal OG palette. The lockup
 * is the compass rose (inverse colours, shared with the site via `rose.tsx`) plus the name in
 * Newsreader 500, drawn from a tiny font subset that ships in the repo (see `loadOgFonts`).
 */
export const OG_SIZE = { width: 1200, height: 630 } as const;

/**
 * Font options for `ImageResponse`: Newsreader 500 restricted to the glyphs of the name ("Path",
 * from the Google Fonts API, OFL, 2 KB), so the share cards need no network at build time. If
 * `SITE.name` changes, regenerate the subset with the new letters (see `docs/naming.md`).
 */
export async function loadOgFonts() {
  const file = await readFile(
    join(process.cwd(), "src/components/ui/og-fonts/newsreader-500-path.woff"),
  );
  const data = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
  return [{ name: "Newsreader", data, weight: 500 as const, style: "normal" as const }];
}

/** What the card shows on the right: an industry cover or a tool's icon cover. */
export type OgArt = { industry: IndustrySlug } | { tool: IconName };

const ART_W = 448;
const ART_H = 280;

function OgArtPanel({ art }: { art: OgArt }) {
  const common = { width: ART_W, height: ART_H, preserveAspectRatio: "xMidYMid slice" } as const;
  return (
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
        border: `2px solid ${BORDER}`,
        background: OG_COLORS.surface,
      }}
    >
      {"industry" in art ? (
        <CoverSvg slug={art.industry} palette={OG_PALETTE} {...common} />
      ) : (
        <ToolCoverSvg name={art.tool} palette={OG_PALETTE} {...common} />
      )}
    </div>
  );
}

const BG = "#0e1211";
const TEXT = "#e8ebe5";
const BODY = "#c6ccc4";
const MUTED = "#99a39c";
const BORDER = "#28302c";

function OgSymbol({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48">
      <RoseShapes variant="inverse" />
    </svg>
  );
}

export function OgCard({
  title,
  kicker,
  siteName,
  art,
}: {
  title: string;
  kicker?: string;
  siteName: string;
  art?: OgArt;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: BG,
        color: TEXT,
        padding: 72,
        fontFamily: "sans-serif",
        position: "relative",
      }}
    >
      {art ? <OgArtPanel art={art} /> : null}
      <div
        style={{
          display: "flex",
          fontSize: 26,
          letterSpacing: 3,
          color: MUTED,
          textTransform: "uppercase",
        }}
      >
        {kicker ?? ""}
      </div>
      <div
        style={{
          display: "flex",
          fontSize: art ? 64 : 76,
          ...(art ? { maxWidth: 620 } : {}),
          fontWeight: 700,
          lineHeight: 1.08,
          letterSpacing: -2,
          color: BODY,
        }}
      >
        {title}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          fontFamily: "Newsreader",
          fontSize: 64,
          fontWeight: 500,
          letterSpacing: -0.8,
          borderTop: `2px solid ${BORDER}`,
          paddingTop: 28,
        }}
      >
        <OgSymbol size={54} />
        {siteName}
      </div>
    </div>
  );
}
