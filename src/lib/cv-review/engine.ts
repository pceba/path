/**
 * Reads a CV into sections with the Rust engine (WebAssembly), in this browser tab. The module
 * is a dynamic `import()`, so it stays its own chunk; `CvReview` imports this file only when a CV
 * is chosen, so even the CV review ships no WASM glue until then. The CV bytes never leave the tab.
 */
import { parseSections, type CvKind, type CvSections } from "./sections";

type Engine = typeof import("@/lib/wasm/cw_wasm");

let loading: Promise<Engine> | null = null;

function loadEngine(): Promise<Engine> {
  loading ??= import("@/lib/wasm/cw_wasm")
    .then(async (engine) => {
      await engine.default();
      return engine;
    })
    .catch((error: unknown) => {
      loading = null; // let the next call retry
      throw error;
    });
  return loading;
}

/** Sections of a CV file. Throws an Error with the engine's message if the file is unreadable. */
export async function readCvSections(bytes: Uint8Array, kind: CvKind): Promise<CvSections> {
  const engine = await loadEngine();
  try {
    return parseSections(JSON.parse(engine.cv_sections(bytes, kind)));
  } catch (error) {
    // wasm-bindgen throws the Rust `String` itself, not an Error.
    throw new Error(typeof error === "string" ? error : "No se ha podido leer el archivo.");
  }
}

/** Sections of pasted text (read as a TXT file). */
export function sectionsFromText(text: string): Promise<CvSections> {
  return readCvSections(new TextEncoder().encode(text), "txt");
}
