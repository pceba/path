/**
 * Geometry and colours of the Path compass rose, the single source for the on-page symbol
 * (`PathSymbol`) and the share cards (`og-template`, `og-light`). It has no CSS import on purpose,
 * so next/og can render it. Master drawing: `docs/design/v8-logo-compass.svg` (48 grid, centre 24).
 *
 * The hex values below are the only colour literals of the logo: stone arms with a teal north, and
 * an `inverse` set for the ink panel and teal surfaces (stone arms lightened, sage north). No
 * gradients, filters or animation.
 */
export type RoseVariant = "default" | "inverse";

type RoseColors = {
  /** Lit facet of each stone arm, also the four diagonal rays. */
  light: string;
  /** Shaded facet of each stone arm. */
  dark: string;
  /** North arm, lit and shaded facets. */
  north: string;
  northDark: string;
};

export const ROSE_COLORS: Record<RoseVariant, RoseColors> = {
  default: { light: "#bfc6bb", dark: "#78837b", north: "#0f5f5a", northDark: "#0a4541" },
  inverse: { light: "#f6f7f3", dark: "#d3d9cf", north: "#c9d27e", northDark: "#a9b45a" },
};

const POLYGONS = [
  ["24 3.5 19.6 19.6 24 24", "north"],
  ["24 3.5 28.4 19.6 24 24", "northDark"],
  ["44.5 24 28.4 19.6 24 24", "light"],
  ["44.5 24 28.4 28.4 24 24", "dark"],
  ["24 44.5 28.4 28.4 24 24", "light"],
  ["24 44.5 19.6 28.4 24 24", "dark"],
  ["3.5 24 19.6 28.4 24 24", "light"],
  ["3.5 24 19.6 19.6 24 24", "dark"],
] as const;

/**
 * The rose's shapes in the 48 x 48 grid, as a plain array of SVG elements to place inside an
 * `<svg viewBox="0 0 48 48">`. It is a function, not a component, because Satori (next/og) only
 * accepts intrinsic elements inside an `<svg>`.
 */
export function roseShapes(variant: RoseVariant = "default") {
  const c = ROSE_COLORS[variant];
  return [
    <path
      key="rays"
      d="M17 17 L12.5 12.5 M31 17 L35.5 12.5 M31 31 L35.5 35.5 M17 31 L12.5 35.5"
      stroke={c.light}
      strokeWidth="1.4"
      strokeLinecap="round"
      fill="none"
    />,
    ...POLYGONS.map(([points, tone]) => <polygon key={points} points={points} fill={c[tone]} />),
  ];
}
