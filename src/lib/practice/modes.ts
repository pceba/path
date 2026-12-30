import {
  FAMILIES,
  MODE_META,
  START_MESSAGE,
  type Criterion,
  type CriterionMeta,
  type FamilyId,
  type Mode,
  type ModeId,
  type ModeMeta,
} from "./mode-meta";
import { hydrateMode, type ModeRuntimePayload } from "./mode-runtime";
import { RUNTIME as COMPORTAMIENTO_RUNTIME } from "./runtime/comportamiento";
import { RUNTIME as CONSULTORIA_RUNTIME } from "./runtime/consultoria";
import { RUNTIME as FUSIONES_RUNTIME } from "./runtime/fusiones";
import { RUNTIME as IADATOS_RUNTIME } from "./runtime/iadatos";
import { RUNTIME as LEGAL_RUNTIME } from "./runtime/legal";
import { RUNTIME as MERCADO_RUNTIME } from "./runtime/mercado";
import { RUNTIME as RENTABILIDAD_RUNTIME } from "./runtime/rentabilidad";
import { RUNTIME as STARTUP_RUNTIME } from "./runtime/startup";
import { RUNTIME as TECNICAS_RUNTIME } from "./runtime/tecnicas";

export {
  FAMILIES,
  START_MESSAGE,
  type Criterion,
  type CriterionMeta,
  type FamilyId,
  type Mode,
  type ModeId,
  type ModeMeta,
};

const RUNTIMES: Record<ModeId, ModeRuntimePayload> = {
  consultoria: CONSULTORIA_RUNTIME,
  mercado: MERCADO_RUNTIME,
  rentabilidad: RENTABILIDAD_RUNTIME,
  fusiones: FUSIONES_RUNTIME,
  legal: LEGAL_RUNTIME,
  startup: STARTUP_RUNTIME,
  tecnicas: TECNICAS_RUNTIME,
  iadatos: IADATOS_RUNTIME,
  comportamiento: COMPORTAMIENTO_RUNTIME,
};

/**
 * Full synchronous mode catalogue (metadata + system prompts + rubric hints).
 * Runtime UI code should import `./mode-meta` + `./mode-runtime` (`loadModeRuntime`) instead
 * so prompts stay out of First Load JS.
 */
export const MODES: readonly Mode[] = MODE_META.map((m) => hydrateMode(m.id, RUNTIMES[m.id]));

/** The modes of one family, in menu order. */
export function modesOf(family: FamilyId): Mode[] {
  return MODES.filter((m) => m.family === family);
}

export function getMode(id: ModeId): Mode {
  const mode = MODES.find((m) => m.id === id);
  if (!mode) throw new Error(`Unknown practice mode: ${id}`);
  return mode;
}
