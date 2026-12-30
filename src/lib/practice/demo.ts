import type { ChatMessage } from "../byok/types";
import { DEMO_MESSAGES as COMPORTAMIENTO_DEMO } from "./demos/comportamiento";
import { DEMO_MESSAGES as CONSULTORIA_DEMO } from "./demos/consultoria";
import { DEMO_MESSAGES as FUSIONES_DEMO } from "./demos/fusiones";
import { DEMO_MESSAGES as IADATOS_DEMO } from "./demos/iadatos";
import { DEMO_MESSAGES as LEGAL_DEMO } from "./demos/legal";
import { DEMO_MESSAGES as MERCADO_DEMO } from "./demos/mercado";
import { DEMO_MESSAGES as RENTABILIDAD_DEMO } from "./demos/rentabilidad";
import { DEMO_MESSAGES as STARTUP_DEMO } from "./demos/startup";
import { DEMO_MESSAGES as TECNICAS_DEMO } from "./demos/tecnicas";
import type { ModeId } from "./mode-meta";

/**
 * Full synchronous map of demo transcripts (kept for tests).
 * Runtime UI code should import `./demo-loader` so non-default demos load on demand.
 */
export const DEMO: Record<ModeId, ChatMessage[]> = {
  consultoria: CONSULTORIA_DEMO,
  mercado: MERCADO_DEMO,
  rentabilidad: RENTABILIDAD_DEMO,
  fusiones: FUSIONES_DEMO,
  legal: LEGAL_DEMO,
  startup: STARTUP_DEMO,
  tecnicas: TECNICAS_DEMO,
  iadatos: IADATOS_DEMO,
  comportamiento: COMPORTAMIENTO_DEMO,
};
