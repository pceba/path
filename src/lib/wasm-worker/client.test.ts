import { describe, expect, it, vi } from "vitest";
import { createWasmWorkerClient, type WasmEngine, type WorkerLike } from "./client";
import {
  formatCvError,
  SupersededRequestError,
  toTransferableBuffer,
  UNREADABLE_FILE_ERROR,
  type WasmWorkerRequest,
  type WasmWorkerResponse,
} from "./protocol";

interface PostedCall {
  message: WasmWorkerRequest;
  transfer: Transferable[] | undefined;
}

class FakeWorker implements WorkerLike {
  onmessage: ((event: MessageEvent<WasmWorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  onmessageerror: ((event: MessageEvent) => void) | null = null;
  posted: PostedCall[] = [];
  terminated = false;

  postMessage(message: WasmWorkerRequest, transfer?: Transferable[]): void {
    this.posted.push({ message, transfer });
  }

  terminate(): void {
    this.terminated = true;
  }

  emitResponse(data: WasmWorkerResponse): void {
    this.onmessage?.({ data } as MessageEvent<WasmWorkerResponse>);
  }

  emitError(message = "Worker crashed"): void {
    this.onerror?.({ message } as ErrorEvent);
  }

  emitMessageError(): void {
    this.onmessageerror?.({} as MessageEvent);
  }
}

function makeFakeEngine(overrides: Partial<WasmEngine> = {}): WasmEngine {
  return {
    parse_cv: vi.fn(() => JSON.stringify({ skills: ["SQL"] })),
    cv_sections: vi.fn(() => JSON.stringify({ education: "UCM", experience: "" })),
    rank: vi.fn(() => JSON.stringify([{ index: 0, score: 10, reasons: [] }])),
    set_postings: vi.fn(() => 1),
    rank_cached: vi.fn(() => JSON.stringify([{ index: 0, score: 10, reasons: [] }])),
    ...overrides,
  } as unknown as WasmEngine;
}

describe("wasm-worker protocol helpers", () => {
  it("transfers full-buffer Uint8Array directly and copies subarrays", () => {
    const full = new Uint8Array([1, 2, 3, 4]);
    const transferredFull = toTransferableBuffer(full);
    expect(transferredFull).toBe(full.buffer);

    const parent = new Uint8Array([10, 20, 30, 40, 50]);
    const slice = parent.subarray(1, 4);
    const transferredSlice = toTransferableBuffer(slice);
    expect(transferredSlice).not.toBe(parent.buffer);
    expect(Array.from(new Uint8Array(transferredSlice))).toEqual([20, 30, 40]);
  });

  it("preserves Rust string errors and maps non-string errors to the Spanish fallback", () => {
    expect(formatCvError("El PDF esta cifrado.")).toBe("El PDF esta cifrado.");
    expect(formatCvError(new Error("boom"))).toBe(UNREADABLE_FILE_ERROR);
    expect(formatCvError(null)).toBe(UNREADABLE_FILE_ERROR);
    expect(formatCvError(42)).toBe(UNREADABLE_FILE_ERROR);
  });
});

describe("createWasmWorkerClient", () => {
  it("correlates out-of-order responses by request ID and reuses one worker", async () => {
    const workers: FakeWorker[] = [];
    const client = createWasmWorkerClient({
      hasWorker: () => true,
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w;
      },
    });

    const p1 = client.parseCv(new Uint8Array([1, 2]), "txt");
    const p2 = client.cvSections(new Uint8Array([3, 4]), "pdf");

    expect(workers).toHaveLength(1);
    const worker = workers[0]!;
    expect(worker.posted).toHaveLength(2);
    const id1 = worker.posted[0]!.message.id;
    const id2 = worker.posted[1]!.message.id;
    expect(id1).not.toBe(id2);

    // Respond in reverse order.
    worker.emitResponse({ id: id2, ok: true, json: '{"education":"A"}' });
    worker.emitResponse({ id: id1, ok: true, json: '{"skills":["Python"]}' });

    await expect(p1).resolves.toBe('{"skills":["Python"]}');
    await expect(p2).resolves.toBe('{"education":"A"}');
  });

  it("transfers ArrayBuffer for parse_cv and cv_sections, copying only subarrays", async () => {
    const worker = new FakeWorker();
    const client = createWasmWorkerClient({
      hasWorker: () => true,
      createWorker: () => worker,
    });

    const fullBytes = new Uint8Array([7, 8, 9]);
    const p1 = client.parseCv(fullBytes, "docx");
    const call1 = worker.posted[0]!;
    expect(call1.message.op).toBe("parse_cv");
    if (call1.message.op === "parse_cv") {
      expect(call1.message.buffer).toBe(fullBytes.buffer);
      expect(call1.transfer).toEqual([fullBytes.buffer]);
    }
    worker.emitResponse({ id: call1.message.id, ok: true, json: "{}" });
    await p1;

    const parent = new Uint8Array([1, 2, 3, 4, 5]);
    const sub = parent.subarray(2, 5);
    const p2 = client.cvSections(sub, "pdf");
    const call2 = worker.posted[1]!;
    expect(call2.message.op).toBe("cv_sections");
    if (call2.message.op === "cv_sections") {
      expect(call2.message.buffer).not.toBe(parent.buffer);
      expect(Array.from(new Uint8Array(call2.message.buffer))).toEqual([3, 4, 5]);
      expect(call2.transfer).toEqual([call2.message.buffer]);
    }
    worker.emitResponse({ id: call2.message.id, ok: true, json: "{}" });
    await p2;
  });

  it("supersedes older pending rank requests when a newer rank arrives", async () => {
    const worker = new FakeWorker();
    const client = createWasmWorkerClient({
      hasWorker: () => true,
      createWorker: () => worker,
    });

    const r1 = client.rank('{"v":1}', "[]");
    const r2 = client.rank('{"v":2}', "[]");

    await expect(r1).rejects.toBeInstanceOf(SupersededRequestError);

    const id1 = worker.posted[0]!.message.id;
    const id2 = worker.posted[1]!.message.id;

    // A late response for id1 must be ignored; id2 resolves cleanly.
    worker.emitResponse({ id: id1, ok: true, json: '[{"index":99}]' });
    worker.emitResponse({ id: id2, ok: true, json: '[{"index":1}]' });

    await expect(r2).resolves.toBe('[{"index":1}]');
  });

  it("propagates worker error responses as Error instances", async () => {
    const worker = new FakeWorker();
    const client = createWasmWorkerClient({
      hasWorker: () => true,
      createWorker: () => worker,
    });

    const p = client.parseCv(new Uint8Array([1]), "pdf");
    worker.emitResponse({
      id: worker.posted[0]!.message.id,
      ok: false,
      error: UNREADABLE_FILE_ERROR,
    });

    await expect(p).rejects.toThrow(UNREADABLE_FILE_ERROR);
  });

  it("rejects active promises on worker error event, resets the worker, and recovers on next call", async () => {
    const workers: FakeWorker[] = [];
    const client = createWasmWorkerClient({
      hasWorker: () => true,
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w;
      },
    });

    const p1 = client.parseCv(new Uint8Array([1]), "txt");
    const p2 = client.rank("{}", "[]");
    expect(workers).toHaveLength(1);

    workers[0]!.emitError("Worker script failed");

    await expect(p1).rejects.toThrow("Worker script failed");
    await expect(p2).rejects.toThrow("Worker script failed");
    expect(workers[0]!.terminated).toBe(true);

    // Next call creates a brand-new worker, re-hydrates postingsJson, and succeeds.
    const p3 = client.rank("{}", "[]");
    expect(workers).toHaveLength(2);
    const req3 = workers[1]!.posted[0]!.message;
    expect(req3.op).toBe("rank");
    if (req3.op === "rank") {
      expect(req3.postingsJson).toBe("[]");
    }
    workers[1]!.emitResponse({ id: req3.id, ok: true, json: '[{"index":0}]' });
    await expect(p3).resolves.toBe('[{"index":0}]');
  });

  it("omits postingsJson on repeat rank calls for the same dataset and refreshes when dataset changes", async () => {
    const worker = new FakeWorker();
    const client = createWasmWorkerClient({
      hasWorker: () => true,
      createWorker: () => worker,
    });

    const datasetA = [{ id: 1 }];
    const datasetB = [{ id: 2 }];

    const r1 = client.rank('{"v":1}', '[{"id":1}]', datasetA);
    const req1 = worker.posted[0]!.message;
    expect(req1).toEqual({
      id: req1.id,
      op: "rank",
      profileJson: '{"v":1}',
      postingsJson: '[{"id":1}]',
    });
    worker.emitResponse({ id: req1.id, ok: true, json: '[{"index":0}]' });
    await expect(r1).resolves.toBe('[{"index":0}]');

    // Same dataset reference: postingsJson must be omitted.
    const r2 = client.rank('{"v":2}', '[{"id":1}]', datasetA);
    const req2 = worker.posted[1]!.message;
    expect(req2).toEqual({
      id: req2.id,
      op: "rank",
      profileJson: '{"v":2}',
    });
    expect("postingsJson" in req2).toBe(false);
    worker.emitResponse({ id: req2.id, ok: true, json: '[{"index":0}]' });
    await expect(r2).resolves.toBe('[{"index":0}]');

    // New dataset reference: postingsJson must be re-sent.
    const r3 = client.rank('{"v":2}', '[{"id":2}]', datasetB);
    const req3 = worker.posted[2]!.message;
    expect(req3).toEqual({
      id: req3.id,
      op: "rank",
      profileJson: '{"v":2}',
      postingsJson: '[{"id":2}]',
    });
    worker.emitResponse({ id: req3.id, ok: true, json: '[{"index":0}]' });
    await expect(r3).resolves.toBe('[{"index":0}]');
  });

  it("re-hydrates postingsJson after a rank error response", async () => {
    const worker = new FakeWorker();
    const client = createWasmWorkerClient({
      hasWorker: () => true,
      createWorker: () => worker,
    });

    const r1 = client.rank('{"v":1}', '[{"id":1}]');
    worker.emitResponse({ id: worker.posted[0]!.message.id, ok: false, error: "bad postings" });
    await expect(r1).rejects.toThrow("bad postings");

    const r2 = client.rank('{"v":1}', '[{"id":1}]');
    const req2 = worker.posted[1]!.message;
    expect(req2.op).toBe("rank");
    if (req2.op === "rank") {
      expect(req2.postingsJson).toBe('[{"id":1}]');
    }
    worker.emitResponse({ id: req2.id, ok: true, json: '[{"index":0}]' });
    await expect(r2).resolves.toBe('[{"index":0}]');
  });

  it("resets the worker on messageerror events", async () => {
    const workers: FakeWorker[] = [];
    const client = createWasmWorkerClient({
      hasWorker: () => true,
      createWorker: () => {
        const w = new FakeWorker();
        workers.push(w);
        return w;
      },
    });

    const p1 = client.rank("{}", "[]");
    workers[0]!.emitMessageError();
    await expect(p1).rejects.toThrow("WASM worker message could not be deserialized.");
    expect(workers[0]!.terminated).toBe(true);
  });

  it("falls back to main-thread WASM when Worker is undefined", async () => {
    const engine = makeFakeEngine({
      parse_cv: vi.fn((bytes: Uint8Array | number[], kind: string) => {
        if (kind === "pdf") throw "PDF corrupto";
        if (kind === "docx") throw new Error("unexpected object");
        return JSON.stringify({ bytes: Array.from(bytes), kind });
      }),
    });

    const client = createWasmWorkerClient({
      hasWorker: () => false,
      loadFallbackEngine: async () => engine,
    });

    await expect(client.parseCv(new Uint8Array([65, 66]), "txt")).resolves.toBe(
      JSON.stringify({ bytes: [65, 66], kind: "txt" }),
    );
    await expect(client.parseCv(new Uint8Array([1]), "pdf")).rejects.toThrow("PDF corrupto");
    await expect(client.parseCv(new Uint8Array([1]), "docx")).rejects.toThrow(
      UNREADABLE_FILE_ERROR,
    );
    await expect(client.cvSections(new Uint8Array([1]), "txt")).resolves.toBe(
      JSON.stringify({ education: "UCM", experience: "" }),
    );
    await expect(client.rank("{}", "[]")).resolves.toBe(
      JSON.stringify([{ index: 0, score: 10, reasons: [] }]),
    );
  });

  it("falls back to main-thread WASM when Worker constructor throws", async () => {
    const engine = makeFakeEngine();
    const client = createWasmWorkerClient({
      hasWorker: () => true,
      createWorker: () => {
        throw new Error("CSP blocked worker");
      },
      loadFallbackEngine: async () => engine,
    });

    await expect(client.rank("{}", "[]")).resolves.toBe(
      JSON.stringify([{ index: 0, score: 10, reasons: [] }]),
    );
    expect(engine.set_postings).toHaveBeenCalledTimes(1);
    expect(engine.set_postings).toHaveBeenCalledWith("[]");
    expect(engine.rank_cached).toHaveBeenCalledTimes(1);
    expect(engine.rank_cached).toHaveBeenCalledWith("{}");

    // Second call with the same postings reuses the cached index.
    await expect(client.rank('{"v":2}', "[]")).resolves.toBe(
      JSON.stringify([{ index: 0, score: 10, reasons: [] }]),
    );
    expect(engine.set_postings).toHaveBeenCalledTimes(1);
    expect(engine.rank_cached).toHaveBeenCalledTimes(2);
    expect(engine.rank_cached).toHaveBeenLastCalledWith('{"v":2}');

    // Changing postings refreshes the cached index.
    await expect(client.rank('{"v":2}', '[{"id":1}]')).resolves.toBe(
      JSON.stringify([{ index: 0, score: 10, reasons: [] }]),
    );
    expect(engine.set_postings).toHaveBeenCalledTimes(2);
    expect(engine.set_postings).toHaveBeenLastCalledWith('[{"id":1}]');
  });

  it("supersedes older rank calls in fallback mode while engine is still loading", async () => {
    let resolveEngine!: (engine: WasmEngine) => void;
    const enginePromise = new Promise<WasmEngine>((resolve) => {
      resolveEngine = resolve;
    });
    const engine = makeFakeEngine({
      rank_cached: vi.fn((profileJson: string) => `ranked:${profileJson}`),
    });

    const client = createWasmWorkerClient({
      hasWorker: () => false,
      loadFallbackEngine: () => enginePromise,
    });

    const r1 = client.rank('{"v":1}', "[]");
    const r2 = client.rank('{"v":2}', "[]");
    resolveEngine(engine);

    await expect(r1).rejects.toBeInstanceOf(SupersededRequestError);
    await expect(r2).resolves.toBe('ranked:{"v":2}');
    expect(engine.set_postings).toHaveBeenCalledTimes(1);
    expect(engine.set_postings).toHaveBeenCalledWith("[]");
    expect(engine.rank_cached).toHaveBeenCalledTimes(1);
    expect(engine.rank_cached).toHaveBeenCalledWith('{"v":2}');
  });
});
