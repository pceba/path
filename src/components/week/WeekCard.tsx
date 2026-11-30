import { loadProgrammes } from "@/lib/calendar/programmes";
import type { WeekApplication } from "@/lib/week/types";
import { datedProgrammes } from "@/lib/week/programmes";
import { NextCard } from "./NextCard";

/**
 * Server wrapper of the "Lo siguiente" card on `/cuenta`: reads the calendar YAML and hands the
 * client only the rows that publish a date, which today is none. Pass the signed-in rows as
 * `remoteApplications`. (The home no longer shows it: home v7 plan.)
 */
export function WeekCard({
  remoteApplications = null,
}: {
  remoteApplications?: WeekApplication[] | null;
}) {
  const programmes = datedProgrammes(loadProgrammes().programmes);
  return <NextCard programmes={programmes} remote={remoteApplications} />;
}
