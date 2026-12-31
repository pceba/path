/**
 * Dedicated module Web Worker that lazily loads `@/lib/wasm/cw_match_wasm` for `rank`,
 * `@/lib/wasm/cw_cv_wasm` for `parse_cv` / `cv_sections`, and `@/lib/wasm/cw_pdf_wasm` on demand
 * for PDF text extraction off the main thread.
 */
import {
  formatCvError,
  formatEngineError,
  type WasmWorkerRequest,
  type WasmWorkerResponse,
} from "./protocol";

type MatchEngine = typeof import("@/lib/wasm/cw_match_wasm");
type CvEngine = typeof import("@/lib/wasm/cw_cv_wasm");
type PdfEngine = typeof import("@/lib/wasm/cw_pdf_wasm");

interface WorkerScope {
  onmessage: ((event: MessageEvent<WasmWorkerRequest>) => void) | null;
  postMessage(message: WasmWorkerResponse): void;
}

const workerScope = self as unknown as WorkerScope;
const textEncoder = new TextEncoder();

let matchLoading: Promise<MatchEngine> | null = null;
let cvLoading: Promise<CvEngine> | null = null;
let pdfLoading: Promise<PdfEngine> | null = null;
let latestRankId = 0;

function loadMatchEngine(): Promise<MatchEngine> {
  matchLoading ??= import("@/lib/wasm/cw_match_wasm")
    .then(async (engine) => {
      await engine.default();
      return engine;
    })
    .catch((error: unknown) => {
      matchLoading = null; // allow the next request to retry (e.g. after a transient network error)
      throw error;
    });
  return matchLoading;
}

function loadCvEngine(): Promise<CvEngine> {
  cvLoading ??= import("@/lib/wasm/cw_cv_wasm")
    .then(async (engine) => {
      await engine.default();
      return engine;
    })
    .catch((error: unknown) => {
      cvLoading = null; // allow the next request to retry (e.g. after a transient network error)
      throw error;
    });
  return cvLoading;
}

function loadPdfEngine(): Promise<PdfEngine> {
  pdfLoading ??= import("@/lib/wasm/cw_pdf_wasm")
    .then(async (engine) => {
      await engine.default();
      return engine;
    })
    .catch((error: unknown) => {
      pdfLoading = null; // allow the next request to retry (e.g. after a transient network error)
      throw error;
    });
  return pdfLoading;
}

workerScope.onmessage = (event: MessageEvent<WasmWorkerRequest>) => {
  const req = event.data;
  if (req.op === "rank") {
    latestRankId = req.id;
  }

  void handleRequest(req);
};

async function handleRequest(req: WasmWorkerRequest): Promise<void> {
  if (req.op === "rank") {
    let engine: MatchEngine;
    try {
      engine = await loadMatchEngine();
    } catch (error) {
      workerScope.postMessage({
        id: req.id,
        ok: false,
        error: formatEngineError(error),
      });
      return;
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

    try {
      const json = engine.rank(req.profileJson, req.postingsJson);
      workerScope.postMessage({ id: req.id, ok: true, json });
    } catch (error) {
      workerScope.postMessage({ id: req.id, ok: false, error: formatEngineError(error) });
    }
    return;
  }

  if (req.kind === "pdf") {
    let pdfEngine: PdfEngine;
    let cvEngine: CvEngine;
    try {
      [pdfEngine, cvEngine] = await Promise.all([loadPdfEngine(), loadCvEngine()]);
    } catch (error) {
      workerScope.postMessage({
        id: req.id,
        ok: false,
        error: formatEngineError(error),
      });
      return;
    }

    try {
      const text = pdfEngine.extract_pdf_text(new Uint8Array(req.buffer));
      const utf8 = textEncoder.encode(text);
      const json =
        req.op === "parse_cv" ? cvEngine.parse_cv(utf8, "txt") : cvEngine.cv_sections(utf8, "txt");
      workerScope.postMessage({ id: req.id, ok: true, json });
    } catch (error) {
      workerScope.postMessage({ id: req.id, ok: false, error: formatCvError(error) });
    }
    return;
  }

  let engine: CvEngine;
  try {
    engine = await loadCvEngine();
  } catch (error) {
    workerScope.postMessage({
      id: req.id,
      ok: false,
      error: formatEngineError(error),
    });
    return;
  }

  try {
    const json =
      req.op === "parse_cv"
        ? engine.parse_cv(new Uint8Array(req.buffer), req.kind)
        : engine.cv_sections(new Uint8Array(req.buffer), req.kind);
    workerScope.postMessage({ id: req.id, ok: true, json });
  } catch (error) {
    workerScope.postMessage({ id: req.id, ok: false, error: formatCvError(error) });
  }
}
