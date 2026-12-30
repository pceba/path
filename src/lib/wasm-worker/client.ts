/**
 * Shared client for the WASM Web Worker. Manages lazy worker creation, request-ID correlation,
 * zero-copy `ArrayBuffer` transfers for CV bytes, latest-request-wins cancellation for `rank`,
 * worker error recovery, and a main-thread fallback when `Worker` is unavailable or fails to start.
 */
import {
  formatCvError,
  SupersededRequestError,
  toTransferableBuffer,
  type CvKind,
  type WasmWorkerRequest,
  type WasmWorkerResponse,
} from "./protocol";

export type WasmEngine = typeof import("@/lib/wasm/cw_wasm");

export interface WorkerLike {
  onmessage: ((event: MessageEvent<WasmWorkerResponse>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onmessageerror?: ((event: MessageEvent) => void) | null;
  postMessage(message: WasmWorkerRequest, transfer?: Transferable[]): void;
  terminate(): void;
}

export interface WasmWorkerClientOptions {
  /** Factory for creating the Worker; defaults to the native module Web Worker. */
  createWorker?: () => WorkerLike;
  /** Checks whether Workers are available in this environment; defaults to `typeof Worker !== "undefined"`. */
  hasWorker?: () => boolean;
  /** Fallback main-thread WASM loader; defaults to dynamic `import("@/lib/wasm/cw_wasm")`. */
  loadFallbackEngine?: () => Promise<WasmEngine>;
}

interface PendingRequest {
  op: WasmWorkerRequest["op"];
  resolve: (json: string) => void;
  reject: (error: Error) => void;
}

export interface WasmWorkerClient {
  parseCv(bytes: Uint8Array, kind: CvKind): Promise<string>;
  cvSections(bytes: Uint8Array, kind: CvKind): Promise<string>;
  rank(profileJson: string, postingsJson: string, datasetKey?: object | string): Promise<string>;
}

function defaultCreateWorker(): WorkerLike {
  return new Worker(new URL("./wasm.worker.ts", import.meta.url), { type: "module" });
}

function defaultHasWorker(): boolean {
  return typeof Worker !== "undefined";
}

function createFallbackLoader(): () => Promise<WasmEngine> {
  let loading: Promise<WasmEngine> | null = null;
  return () => {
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
  };
}

export function createWasmWorkerClient(options: WasmWorkerClientOptions = {}): WasmWorkerClient {
  const createWorker = options.createWorker ?? defaultCreateWorker;
  const hasWorker = options.hasWorker ?? defaultHasWorker;
  const loadFallbackEngine = options.loadFallbackEngine ?? createFallbackLoader();

  let worker: WorkerLike | null = null;
  let nextId = 1;
  let activeRankId: number | null = null;
  let loadedDatasetKey: object | string | null = null;
  let fallbackRankSeq = 0;
  let fallbackDatasetKey: object | string | null = null;
  const pending = new Map<number, PendingRequest>();

  function supersedeActiveRank(): void {
    if (activeRankId === null) return;
    const prev = pending.get(activeRankId);
    if (prev) {
      pending.delete(activeRankId);
      prev.reject(new SupersededRequestError());
    }
    activeRankId = null;
  }

  function resetWorker(reason: string): void {
    const broken = worker;
    worker = null;
    activeRankId = null;
    loadedDatasetKey = null;
    if (broken) {
      broken.onmessage = null;
      broken.onerror = null;
      if ("onmessageerror" in broken) broken.onmessageerror = null;
      try {
        broken.terminate();
      } catch {
        // Ignore termination failures on an already-broken worker.
      }
    }
    const inflight = [...pending.values()];
    pending.clear();
    const err = new Error(reason);
    for (const item of inflight) {
      item.reject(err);
    }
  }

  function getOrStartWorker(): WorkerLike | null {
    if (worker) return worker;
    if (!hasWorker()) return null;

    try {
      const instance = createWorker();
      instance.onmessage = (event: MessageEvent<WasmWorkerResponse>) => {
        const res = event.data;
        const entry = pending.get(res.id);
        if (!entry) return;
        pending.delete(res.id);
        if (entry.op === "rank" && activeRankId === res.id) {
          activeRankId = null;
        }
        if (res.ok) {
          entry.resolve(res.json);
        } else if (res.superseded) {
          entry.reject(new SupersededRequestError(res.error));
        } else {
          if (entry.op === "rank") {
            loadedDatasetKey = null;
          }
          entry.reject(new Error(res.error));
        }
      };
      instance.onerror = (event: ErrorEvent) => {
        const message =
          typeof event?.message === "string" && event.message.length > 0
            ? event.message
            : "WASM worker failed.";
        resetWorker(message);
      };
      instance.onmessageerror = () => {
        resetWorker("WASM worker message could not be deserialized.");
      };
      worker = instance;
      return instance;
    } catch {
      worker = null;
      return null;
    }
  }

  function callWorker(
    instance: WorkerLike,
    request: WasmWorkerRequest,
    transfer?: Transferable[],
  ): Promise<string> {
    if (request.op === "rank") {
      supersedeActiveRank();
      activeRankId = request.id;
    }

    return new Promise<string>((resolve, reject) => {
      pending.set(request.id, { op: request.op, resolve, reject });
      try {
        if (transfer && transfer.length > 0) {
          instance.postMessage(request, transfer);
        } else {
          instance.postMessage(request);
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to post to WASM worker.";
        resetWorker(message);
      }
    });
  }

  async function parseCv(bytes: Uint8Array, kind: CvKind): Promise<string> {
    const instance = getOrStartWorker();
    if (instance) {
      const buffer = toTransferableBuffer(bytes);
      return callWorker(instance, { id: nextId++, op: "parse_cv", buffer, kind }, [buffer]);
    }
    const engine = await loadFallbackEngine();
    try {
      return engine.parse_cv(bytes, kind);
    } catch (error) {
      throw new Error(formatCvError(error));
    }
  }

  async function cvSections(bytes: Uint8Array, kind: CvKind): Promise<string> {
    const instance = getOrStartWorker();
    if (instance) {
      const buffer = toTransferableBuffer(bytes);
      return callWorker(instance, { id: nextId++, op: "cv_sections", buffer, kind }, [buffer]);
    }
    const engine = await loadFallbackEngine();
    try {
      return engine.cv_sections(bytes, kind);
    } catch (error) {
      throw new Error(formatCvError(error));
    }
  }

  async function rank(
    profileJson: string,
    postingsJson: string,
    datasetKey: object | string = postingsJson,
  ): Promise<string> {
    const instance = getOrStartWorker();
    if (instance) {
      const needsPostings = loadedDatasetKey !== datasetKey;
      loadedDatasetKey = datasetKey;
      const request: WasmWorkerRequest = needsPostings
        ? { id: nextId++, op: "rank", profileJson, postingsJson }
        : { id: nextId++, op: "rank", profileJson };
      return callWorker(instance, request);
    }
    const seq = ++fallbackRankSeq;
    const engine = await loadFallbackEngine();
    if (seq !== fallbackRankSeq) {
      throw new SupersededRequestError();
    }
    if (fallbackDatasetKey !== datasetKey) {
      engine.set_postings(postingsJson);
      fallbackDatasetKey = datasetKey;
    }
    return engine.rank_cached(profileJson);
  }

  return { parseCv, cvSections, rank };
}

const sharedClient = createWasmWorkerClient();

export function runParseCv(bytes: Uint8Array, kind: CvKind): Promise<string> {
  return sharedClient.parseCv(bytes, kind);
}

export function runCvSections(bytes: Uint8Array, kind: CvKind): Promise<string> {
  return sharedClient.cvSections(bytes, kind);
}

export function runRank(
  profileJson: string,
  postingsJson: string,
  datasetKey?: object | string,
): Promise<string> {
  return sharedClient.rank(profileJson, postingsJson, datasetKey);
}
