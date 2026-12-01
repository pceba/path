import { readFileSync } from "node:fs";
import path from "node:path";
import { parseEvents } from "./events";
import type { EventFile } from "./types";

/** Server only: reads and validates `content/eventos/eventos.yaml`. */
export function loadEvents(): EventFile {
  const file = path.join(process.cwd(), "content", "eventos", "eventos.yaml");
  return parseEvents(readFileSync(file, "utf8"));
}
