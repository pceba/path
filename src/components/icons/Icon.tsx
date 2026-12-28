import { ICON_SHAPES, type IconName } from "./shapes";

/**
 * The glyph's elements (no `<svg>`), so OG images can place them inside their own SVG. A plain
 * function, not a component: Satori only accepts intrinsic elements inside `<svg>`.
 */
export function iconGlyph(name: IconName): React.JSX.Element[] {
  return ICON_SHAPES[name].map((s, i) =>
    s.fill ? <path key={i} d={s.d} fill="currentColor" stroke="none" /> : <path key={i} d={s.d} />,
  );
}

/**
 * 24 px stroke icon. Decorative by default (`aria-hidden`); pass `title` only when the icon is
 * the sole content of its control or carries meaning by itself. Colour follows `currentColor`.
 * Size comes from `size` (px) or, when a class sets width/height, from the CSS.
 */
export function Icon({
  name,
  title,
  size = 24,
  className,
}: {
  name: IconName;
  title?: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      data-icon={name}
      {...(title
        ? { role: "img", "aria-label": title }
        : { "aria-hidden": true, focusable: false })}
    >
      {title ? <title>{title}</title> : null}
      {iconGlyph(name)}
    </svg>
  );
}
