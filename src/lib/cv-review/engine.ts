/**
 * Reads a CV into sections with the Rust engine (WebAssembly), in this browser tab. The module
 * is the same dynamic `import()` the matching page uses, so it stays its own chunk and no other
 * page pays for it. The CV bytes never leave the tab.
 */
import { cvKind, type CvKind } from "@/components/match/engine";
import { parseSections, type CvSections } from "./sections";

export { cvKind, type CvKind };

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
