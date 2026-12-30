/**
 * Dedicated module Web Worker that lazily loads `@/lib/wasm/cw_wasm` and executes
 * `parse_cv`, `cv_sections`, and `rank` off the main thread.
 */
import {
  formatCvError,
  formatEngineError,
  type WasmWorkerRequest,
  type WasmWorkerResponse,
} from "./protocol";

type Engine = typeof import("@/lib/wasm/cw_wasm");

interface WorkerScope {
  onmessage: ((event: MessageEvent<WasmWorkerRequest>) => void) | null;
  postMessage(message: WasmWorkerResponse): void;
}

const workerScope = self as unknown as WorkerScope;

let loading: Promise<Engine> | null = null;
let latestRankId = 0;
let latestPostingsId = 0;
let postingsLoadError: string | null = null;

function loadEngine(): Promise<Engine> {
  loading ??= import("@/lib/wasm/cw_wasm")
    .then(async (engine) => {
      await engine.default();
      return engine;
    })
    .catch((error: unknown) => {
      loading = null; // allow the next request to retry (e.g. after a transient network error)
      throw error;
    });
  return loading;
}

workerScope.onmessage = (event: MessageEvent<WasmWorkerRequest>) => {
  const req = event.data;
  if (req.op === "rank") {
    latestRankId = req.id;
    if (req.postingsJson !== undefined) {
      latestPostingsId = req.id;
    }
  }

  void handleRequest(req);
};

async function handleRequest(req: WasmWorkerRequest): Promise<void> {
  let engine: Engine;
  try {
    engine = await loadEngine();
  } catch (error) {
    workerScope.postMessage({
      id: req.id,
      ok: false,
      error: formatEngineError(error),
    });
    return;
  }

  if (req.op === "rank") {
    // Apply the latest in-flight dataset update even if this rank request was superseded by a
    // newer profile edit sharing the same dataset (which omits `postingsJson`).
    if (req.postingsJson !== undefined && req.id === latestPostingsId) {
      try {
        engine.set_postings(req.postingsJson);
        postingsLoadError = null;
      } catch (error) {
        postingsLoadError = formatEngineError(error);
        workerScope.postMessage({
          id: req.id,
          ok: false,
          error: postingsLoadError,
        });
        return;
      }
    }

    if (req.id !== latestRankId) {
      workerScope.postMessage({
        id: req.id,
        ok: false,
        error: "Ranking request superseded by a newer request.",
        superseded: true,
      });
      return;
    }

    if (postingsLoadError !== null) {
      workerScope.postMessage({
        id: req.id,
        ok: false,
        error: postingsLoadError,
      });
      return;
    }
  }

  try {
    let json: string;
    if (req.op === "parse_cv") {
      json = engine.parse_cv(new Uint8Array(req.buffer), req.kind);
    } else if (req.op === "cv_sections") {
      json = engine.cv_sections(new Uint8Array(req.buffer), req.kind);
    } else {
      json = engine.rank_cached(req.profileJson);
    }
    workerScope.postMessage({ id: req.id, ok: true, json });
  } catch (error) {
    const message = req.op === "rank" ? formatEngineError(error) : formatCvError(error);
    workerScope.postMessage({ id: req.id, ok: false, error: message });
  }
}
