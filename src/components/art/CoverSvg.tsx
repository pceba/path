import type { SVGProps } from "react";
import type { IndustrySlug } from "../../../content/catalog";
import { iconGlyph, type IconName } from "../icons";
import {
  COVER_VIEWBOX,
  coverShapes,
  gridShapes,
  stairs,
  type CoverRole,
  type CoverShape,
  type CoverSize,
} from "./cover";

/** What a palette gives one element: a class (web, tokens) or literal paint (OG, Satori). */
export type Paint = { className?: string; fill?: string; stroke?: string; fillOpacity?: number };
export type CoverPalette = {
  fill: (role: CoverRole) => Paint;
  stroke: (role: CoverRole) => Paint;
};

function paintProps(shape: CoverShape, pal: CoverPalette) {
  const f = shape.fill ? pal.fill(shape.fill) : undefined;
  const s = shape.stroke ? pal.stroke(shape.stroke) : undefined;
  const className = [f?.className, s?.className].filter(Boolean).join(" ") || undefined;
  return {
    className,
    fill: f ? f.fill : "none",
    fillOpacity: f?.fillOpacity,
    stroke: s?.stroke,
    strokeWidth: s ? shape.sw : undefined,
    strokeDasharray: shape.dash,
    strokeLinecap: s ? ("round" as const) : undefined,
    strokeLinejoin: s ? ("round" as const) : undefined,
  };
}

/**
 * The shapes of one cover as SVG elements (no `<svg>` wrapper). A plain function, not a
 * component: Satori only accepts intrinsic elements inside `<svg>`.
 */
export function renderShapes(shapes: CoverShape[], palette: CoverPalette): React.JSX.Element[] {
  return shapes.map((s, i) => {
    const p = paintProps(s, palette);
    if (s.k === "rect") {
      return <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} {...p} />;
    }
    if (s.k === "circle") return <circle key={i} cx={s.cx} cy={s.cy} r={s.r} {...p} />;
    return <path key={i} d={s.d} {...p} />;
  });
}

export const COVER_VIEWBOX_ATTR = `0 0 ${COVER_VIEWBOX.w} ${COVER_VIEWBOX.h}`;

type SvgRest = Omit<SVGProps<SVGSVGElement>, "viewBox">;

/** A whole cover for one industry, palette-agnostic (see `CoverArt` and the OG template). */
export function CoverSvg({
  slug,
  size = "hero",
  palette,
  ...rest
}: { slug: IndustrySlug; size?: CoverSize; palette: CoverPalette } & SvgRest) {
  return (
    <svg viewBox={COVER_VIEWBOX_ATTR} {...rest}>
      {renderShapes(coverShapes(slug, size), palette)}
    </svg>
  );
}

/**
 * Cover for a tool (OG images): its icon, large, on the same grid, with the symbol's step
 * climbing to a lit dot. The icon takes the `ink` role.
 */
export function ToolCoverSvg({
  name,
  palette,
  ...rest
}: { name: IconName; palette: CoverPalette } & SvgRest) {
  const shapes: CoverShape[] = [
    ...gridShapes(),
    { k: "path", d: stairs(204, 172, 284, 36, 3), stroke: "mid", sw: 1.5, lvl: 1 },
    { k: "circle", cx: 284, cy: 36, r: 11, fill: "accentSoft", lvl: 1 },
    { k: "circle", cx: 284, cy: 36, r: 6, fill: "accent", lvl: 1 },
  ];
  const ink = palette.stroke("ink");
  return (
    <svg viewBox={COVER_VIEWBOX_ATTR} {...rest}>
      {renderShapes(shapes, palette)}
      <g
        transform="translate(52 40) scale(5)"
        fill="none"
        stroke={ink.stroke}
        className={ink.className}
        strokeWidth={0.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        color={ink.stroke}
      >
        {iconGlyph(name)}
      </g>
    </svg>
  );
}
