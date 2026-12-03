import Link from "next/link";
import { type FlagEnv, isSponsorshipsEnabled } from "@/lib/flags";
import { SponsoredCard, type SponsoredKind, type SponsoredPlacement } from "./SponsoredCard";
import styles from "./sponsored-card.module.css";

export { SponsoredCard, type SponsoredKind, type SponsoredPlacement };

/** Maximum number of sponsored placements allowed on any single page. */
export const MAX_PLACEMENTS_PER_PAGE = 3;

export type SelectPlacementsOptions = {
  industrySlug?: string;
  now?: Date | string;
};

function isSafeHttpsUrl(href: string): boolean {
  if (!href.startsWith("https://")) {
    return false;
  }
  try {
    return new URL(href).protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Pure filter that selects active placements for the requested moment and optional
 * industry, rejects non-HTTPS destinations, deduplicates by `id`, and caps the result
 * at `MAX_PLACEMENTS_PER_PAGE`.
 */
export function selectActivePlacements(
  placements: readonly SponsoredPlacement[],
  options: SelectPlacementsOptions = {},
): SponsoredPlacement[] {
  const { industrySlug, now = new Date() } = options;
  const nowMs = typeof now === "string" ? Date.parse(now) : now.getTime();
  if (Number.isNaN(nowMs)) {
    return [];
  }

  const seenIds = new Set<string>();
  const active: SponsoredPlacement[] = [];

  for (const placement of placements) {
    if (seenIds.has(placement.id) || !isSafeHttpsUrl(placement.href)) {
      continue;
    }

    const startMs = Date.parse(placement.startsAt);
    const endMs = Date.parse(placement.expiresAt);
    if (Number.isNaN(startMs) || Number.isNaN(endMs) || startMs > endMs) {
      continue;
    }

    if (nowMs < startMs || nowMs > endMs) {
      continue;
    }

    if (industrySlug && !placement.industrySlugs.includes(industrySlug)) {
      continue;
    }

    seenIds.add(placement.id);
    active.push(placement);

    if (active.length >= MAX_PLACEMENTS_PER_PAGE) {
      break;
    }
  }

  return active;
}

export type SponsoredSlotProps = {
  placements: readonly SponsoredPlacement[];
  industrySlug?: string;
  now?: Date | string;
  heading?: string;
  /** Optional environment override for server tests. */
  env?: FlagEnv;
};

/**
 * Renders up to 3 active sponsored placements inside a clearly separated landmark.
 * Returns `null` whenever sponsorships are disabled or no placement is active.
 */
export function SponsoredSlot({
  placements,
  industrySlug,
  now,
  heading = "Programas y eventos destacados",
  env,
}: SponsoredSlotProps) {
  if (!isSponsorshipsEnabled(env)) {
    return null;
  }

  const active = selectActivePlacements(placements, { industrySlug, now });
  if (active.length === 0) {
    return null;
  }

  return (
    <aside className={styles.slot} aria-label="Programas y eventos patrocinados">
      <div className={styles.slotHeader}>
        <div className={styles.slotHeadingGroup}>
          <span className={styles.slotEyebrow}>Espacio patrocinado</span>
          <h2 className={styles.slotHeading}>{heading}</h2>
        </div>
        <Link href="/legal/patrocinio" className={styles.disclosureLink}>
          Cómo funciona el patrocinio
        </Link>
      </div>

      <ul className={styles.grid}>
        {active.map((placement) => (
          <li key={placement.id} className={styles.gridItem}>
            <SponsoredCard placement={placement} />
          </li>
        ))}
      </ul>
    </aside>
  );
}
