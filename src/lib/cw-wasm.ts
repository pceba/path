/**
 * Shared dynamic loader and error normalizer for the Rust WebAssembly engine (`cw-wasm`).
 * Lives outside `src/lib/wasm/` because `crates/cw-wasm/build.sh` regenerates that directory.
 * Keeping `import()` dynamic ensures the bundler splits the WASM glue into its own chunk and
 * keeps it out of First Load JS for routes that do not eagerly import an engine wrapper.
 */

export type Engine = typeof import("@/lib/wasm/cw_wasm");

let loading: Promise<Engine> | null = null;

export function loadEngine(): Promise<Engine> {
  loading ??= import("@/lib/wasm/cw_wasm")
    .then(async (engine) => {
      await engine.default();
      return engine;
    })
    .catch((error: unknown) => {
      loading = null; // let the next call retry (e.g. after a network blip)
      throw error;
    });
  return loading;
}

/** Normalizes raw strings thrown by `wasm-bindgen` into an `Error` with a fallback message. */
export function toEngineError(error: unknown): Error {
  return new Error(typeof error === "string" ? error : "No se ha podido leer el archivo.");
}
