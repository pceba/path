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

  if (req.op === "rank" && req.id !== latestRankId) {
    workerScope.postMessage({
      id: req.id,
      ok: false,
      error: "Ranking request superseded by a newer request.",
      superseded: true,
    });
    return;
  }

  try {
    let json: string;
    if (req.op === "parse_cv") {
      json = engine.parse_cv(new Uint8Array(req.buffer), req.kind);
    } else if (req.op === "cv_sections") {
      json = engine.cv_sections(new Uint8Array(req.buffer), req.kind);
    } else {
      json = engine.rank(req.profileJson, req.postingsJson);
    }
    workerScope.postMessage({ id: req.id, ok: true, json });
  } catch (error) {
    const message = req.op === "rank" ? formatEngineError(error) : formatCvError(error);
    workerScope.postMessage({ id: req.id, ok: false, error: message });
  }
}
