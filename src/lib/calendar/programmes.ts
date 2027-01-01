import { readFileSync } from "node:fs";
import path from "node:path";
import { parseProgrammes } from "./parse";
import type { ProgrammeFile } from "./types";

let cached: ProgrammeFile | null = null;

/** Server only: reads and parses `content/calendario/programas.yaml` once per server process. */
export function loadProgrammes(): ProgrammeFile {
  if (!cached) {
    const file = path.join(process.cwd(), "content", "calendario", "programas.yaml");
    cached = parseProgrammes(readFileSync(file, "utf8"));
  }
  return cached;
}

/** Clears the in-memory programmes cache (used by tests). */
export function resetProgrammesCache(): void {
  cached = null;
}
