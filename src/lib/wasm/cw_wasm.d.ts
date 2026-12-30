/* tslint:disable */
/* eslint-disable */

/**
 * Split a CV into plain-text sections. `kind` is as in `parse_cv`. Returns JSON
 * `{"education","experience","skills","languages","other"}` (each a string, empty when the CV
 * has no such section); throws a `string` error if the file cannot be read.
 */
export function cv_sections(bytes: Uint8Array | number[], kind: string): string;

/**
 * Draft a profile from a CV. `kind` is `"txt"`, `"docx"` or `"pdf"`. Returns the `Profile` as
 * JSON; throws a `string` error if the file cannot be read.
 */
export function parse_cv(bytes: Uint8Array | number[], kind: string): string;

/**
 * Rank postings (JSON array of `Posting`) for a profile (JSON `Profile`). Returns a JSON array
 * of `Ranked`, best first, each pointing at its posting by `index`.
 */
export function rank(profile_json: string, postings_json: string): string;

/**
 * Rank the postings previously loaded via [`set_postings`] for a profile (JSON `Profile`).
 * Returns a JSON array of `Ranked`, best first, or an error string if no postings are loaded.
 */
export function rank_cached(profile_json: string): string;

/**
 * Parse and pre-normalise postings (JSON array of `Posting`) into module-local WASM state for
 * subsequent [`rank_cached`] calls. Returns the number of indexed postings.
 */
export function set_postings(postings_json: string): number;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly cv_sections: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly parse_cv: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly rank: (a: number, b: number, c: number, d: number) => [number, number, number, number];
    readonly rank_cached: (a: number, b: number) => [number, number, number, number];
    readonly set_postings: (a: number, b: number) => [number, number, number];
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
