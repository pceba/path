import type { ChatMessage } from "../byok/types";
import { DEMO_MESSAGES as CONSULTORIA_DEMO } from "./demos/consultoria";
import type { ModeId } from "./mode-meta";

/** Default demo transcript kept inline so the initial setup screen renders immediately. */
export const DEFAULT_DEMO: ChatMessage[] = CONSULTORIA_DEMO;

/** Stable per-mode dynamic loaders so the 8 non-default demo transcripts stay out of First Load JS. */
export const DEMO_LOADERS: Record<ModeId, () => Promise<ChatMessage[]>> = {
  consultoria: () => Promise.resolve(CONSULTORIA_DEMO),
  mercado: () => import("./demos/mercado").then((m) => m.DEMO_MESSAGES),
  rentabilidad: () => import("./demos/rentabilidad").then((m) => m.DEMO_MESSAGES),
  fusiones: () => import("./demos/fusiones").then((m) => m.DEMO_MESSAGES),
  legal: () => import("./demos/legal").then((m) => m.DEMO_MESSAGES),
  startup: () => import("./demos/startup").then((m) => m.DEMO_MESSAGES),
  tecnicas: () => import("./demos/tecnicas").then((m) => m.DEMO_MESSAGES),
  iadatos: () => import("./demos/iadatos").then((m) => m.DEMO_MESSAGES),
  comportamiento: () => import("./demos/comportamiento").then((m) => m.DEMO_MESSAGES),
};
