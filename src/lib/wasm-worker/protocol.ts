/**
 * Typed RPC protocol shared between the main-thread client and the WASM Web Worker.
 * All three `cw_wasm` operations (`parse_cv`, `cv_sections`, `rank`) flow over this contract.
 */

export type CvKind = "txt" | "docx" | "pdf";

export const UNREADABLE_FILE_ERROR = "No se ha podido leer el archivo.";

export type WasmWorkerRequest =
  | { id: number; op: "parse_cv"; buffer: ArrayBuffer; kind: CvKind }
  | { id: number; op: "cv_sections"; buffer: ArrayBuffer; kind: CvKind }
  | { id: number; op: "rank"; profileJson: string; postingsJson?: string };

export type WasmWorkerResponse =
  | { id: number; ok: true; json: string }
  | { id: number; ok: false; error: string; superseded?: boolean };

/** Thrown when an older pending `rank` request is superseded by a newer one. */
export class SupersededRequestError extends Error {
  constructor(message = "Ranking request superseded by a newer request.") {
    super(message);
    this.name = "SupersededRequestError";
  }
}

/**
 * Returns an `ArrayBuffer` suitable for zero-copy `postMessage` transfer.
 * Copies the slice only when `bytes` views a subrange of a larger buffer (or a non-`ArrayBuffer`).
 */
export function toTransferableBuffer(bytes: Uint8Array): ArrayBuffer {
  if (
    bytes.buffer instanceof ArrayBuffer &&
    bytes.byteOffset === 0 &&
    bytes.byteLength === bytes.buffer.byteLength
  ) {
    return bytes.buffer;
  }
  return bytes.slice().buffer;
}

/** Maps a `wasm-bindgen` thrown value from CV parsing to an error string. */
export function formatCvError(error: unknown): string {
  // wasm-bindgen throws the Rust `String` itself, not an Error.
  return typeof error === "string" ? error : UNREADABLE_FILE_ERROR;
}

/** Maps any thrown value from `rank` or engine loading to an error string. */
export function formatEngineError(error: unknown): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  return "WASM engine call failed.";
}
