import { getModeMeta, type Mode, type ModeId } from "./mode-meta";

export type ModeRuntimePayload = {
  system: string;
  rubricHints: Readonly<Record<string, string>>;
};

export function hydrateMode(id: ModeId, payload: ModeRuntimePayload): Mode {
  const meta = getModeMeta(id);
  return {
    ...meta,
    system: payload.system,
    rubric: meta.rubric.map((c) => ({
      ...c,
      hint: payload.rubricHints[c.id] ?? "",
    })),
  };
}

/** Dynamically loads only the requested mode's system prompt and rubric hints. */
export async function loadModeRuntime(id: ModeId): Promise<Mode> {
  let payload: ModeRuntimePayload;
  switch (id) {
    case "consultoria":
      payload = (await import("./runtime/consultoria")).RUNTIME;
      break;
    case "mercado":
      payload = (await import("./runtime/mercado")).RUNTIME;
      break;
    case "rentabilidad":
      payload = (await import("./runtime/rentabilidad")).RUNTIME;
      break;
    case "fusiones":
      payload = (await import("./runtime/fusiones")).RUNTIME;
      break;
    case "legal":
      payload = (await import("./runtime/legal")).RUNTIME;
      break;
    case "startup":
      payload = (await import("./runtime/startup")).RUNTIME;
      break;
    case "tecnicas":
      payload = (await import("./runtime/tecnicas")).RUNTIME;
      break;
    case "iadatos":
      payload = (await import("./runtime/iadatos")).RUNTIME;
      break;
    case "comportamiento":
      payload = (await import("./runtime/comportamiento")).RUNTIME;
      break;
  }
  return hydrateMode(id, payload);
}
