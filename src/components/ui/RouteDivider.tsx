import styles from "./route-divider.module.css";

/**
 * The route line as a section break: a dotted run with a dot at one end (the stop you have
 * reached), the site's signature drawn small. Decorative only (`aria-hidden`), so put the real
 * heading after it; never use it as the only separator of two things that need a landmark.
 *
 * - `tone="quiet"` (default): the dotted rule colour. `tone="accent"`: a teal run, for one break
 *   per page at most.
 * - `dot`: where the stop sits, `start` or `end`.
 * - `inset`: keep the page gutter on both sides (use when the divider is placed in a full-width
 *   region instead of inside a `Page`).
 * - `space`: `section` (default) adds the section margin above and below; `none` leaves spacing
 *   to the parent.
 */
export function RouteDivider({
  tone = "quiet",
  dot = "start",
  inset = false,
  space = "section",
  className,
}: {
  tone?: "quiet" | "accent";
  dot?: "start" | "end";
  inset?: boolean;
  space?: "section" | "none";
  className?: string;
}) {
  const classes = [
    styles.divider,
    tone === "accent" ? styles.accent : "",
    dot === "end" ? styles.end : "",
    inset ? styles.inset : "",
    space === "none" ? styles.flush : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
  return <div className={classes} aria-hidden="true" />;
}
