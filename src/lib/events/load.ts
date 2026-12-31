import { readFileSync } from "node:fs";
import path from "node:path";
import { parseEvents } from "./events";
import type { EventFile } from "./types";

let cached: EventFile | null = null;

/** Server only: reads and validates `content/eventos/eventos.yaml` once per server process. */
export function loadEvents(): EventFile {
  if (!cached) {
    const file = path.join(process.cwd(), "content", "eventos", "eventos.yaml");
    cached = parseEvents(readFileSync(file, "utf8"));
  }
  return cached;
}

/** Clears the in-memory events cache (used by tests). */
export function resetEventsCache(): void {
  cached = null;
}
