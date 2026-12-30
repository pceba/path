/**
 * Reads a CV into sections with the Rust engine (WebAssembly), in a shared Web Worker inside this
 * browser tab. `CvReview` imports this file only when a CV is chosen, so even the CV review ships
 * no WASM glue until then. The CV bytes never leave the tab.
 */
import { mapWasmError, WasmUserError } from "@/lib/cv-wasm-errors";
import { runCvSections } from "@/lib/wasm-worker/client";
import { parseSections, type CvKind, type CvSections } from "./sections";

/** Sections of a CV file. Throws a Spanish WasmUserError if loading or parsing fails. */
export async function readCvSections(bytes: Uint8Array, kind: CvKind): Promise<CvSections> {
  try {
    return parseSections(JSON.parse(await runCvSections(bytes, kind)));
  } catch (error) {
    throw new WasmUserError(mapWasmError(error, "cv"));
  }
}

/** Sections of pasted text (read as a TXT file). */
export function sectionsFromText(text: string): Promise<CvSections> {
  return readCvSections(new TextEncoder().encode(text), "txt");
}
