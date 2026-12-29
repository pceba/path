import type { CSSProperties } from "react";
import { initials } from "@/lib/companies/match";
import styles from "./company-logo.module.css";

/** Letters set so far apart that on a small plate the mark reads as dots: initials there. */
const NOT_WHEN_SMALL = new Set(["/company-logos/cliffordchance.svg"]);

/**
 * A firm's mark on a white plate, always the same box whatever the logo's shape: `contain` fits
 * a long word mark and a square symbol alike. Painted in one ink through a mask, as on the logo
 * wall, so no brand colour competes with the page. Without a logo it shows two letters.
 * Decorative: the firm's name is always written next to it.
 */
export function CompanyLogo({
  name,
  logo,
  size = "md",
}: {
  name: string;
  /** Public URL of the SVG, or null. */
  logo: string | null | undefined;
  size?: "sm" | "md" | "lg" | "fill";
}) {
  const small = size === "sm" || size === "md";
  const shown = logo && small && NOT_WHEN_SMALL.has(logo) ? null : logo;
  return (
    <span className={styles.plate} data-size={size} aria-hidden="true">
      {shown ? (
        <span className={styles.mark} style={{ "--logo": `url(${shown})` } as CSSProperties} />
      ) : (
        <span className={styles.letters}>{initials(name)}</span>
      )}
    </span>
  );
}
