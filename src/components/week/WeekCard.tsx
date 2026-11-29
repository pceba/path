import { loadProgrammes } from "@/lib/calendar/programmes";
import type { WeekApplication } from "@/lib/week/types";
import { datedProgrammes } from "@/lib/week/programmes";
import { NextCard } from "./NextCard";
import styles from "./week.module.css";

/**
 * Server wrapper of the "Lo siguiente" card: reads the calendar YAML (build time on the home) and
 * hands the client only the rows that publish a date, which today is none.
 *
 * - `variant="home"`: only returning visitors (any local data) see it; others see nothing.
 * - `variant="account"`: always; pass the signed-in rows as `remoteApplications`.
 */
export function WeekCard({
  variant,
  remoteApplications = null,
}: {
  variant: "home" | "account";
  remoteApplications?: WeekApplication[] | null;
}) {
  const programmes = datedProgrammes(loadProgrammes().programmes);
  const card = <NextCard variant={variant} programmes={programmes} remote={remoteApplications} />;
  return variant === "home" ? <div className={styles.homeBlock}>{card}</div> : card;
}
