import { describe, expect, it, vi } from "vitest";
import { mapWasmError } from "@/lib/cv-wasm-errors";
import {
  createWasmWorkerClient,
  type CvWasmEngine,
  type MatchWasmEngine,
  type PdfWasmEngine,
  type WorkerLike,
} from "./client";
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

function makeFakeMatchEngine(overrides: Partial<MatchWasmEngine> = {}): MatchWasmEngine {
  return {
    rank: vi.fn(() => JSON.stringify([{ index: 0, score: 10, reasons: [] }])),
    ...overrides,
  } as unknown as MatchWasmEngine;
}

function makeFakeCvEngine(overrides: Partial<CvWasmEngine> = {}): CvWasmEngine {
  return {
    parse_cv: vi.fn(() => JSON.stringify({ skills: ["SQL"] })),
    cv_sections: vi.fn(() => JSON.stringify({ education: "UCM", experience: "" })),
    ...overrides,
  } as unknown as CvWasmEngine;
}

function makeFakePdfEngine(overrides: Partial<PdfWasmEngine> = {}): PdfWasmEngine {
  return {
    extract_pdf_text: vi.fn(() => "Grado en Economía. SQL y Python. Madrid."),
    ...overrides,
  } as unknown as PdfWasmEngine;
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

    // Next call creates a brand-new worker and succeeds.
    const p3 = client.rank("{}", "[]");
    expect(workers).toHaveLength(2);
    const id3 = workers[1]!.posted[0]!.message.id;
    workers[1]!.emitResponse({ id: id3, ok: true, json: '[{"index":0}]' });
    await expect(p3).resolves.toBe('[{"index":0}]');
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
    const cvEngine = makeFakeCvEngine({
      parse_cv: vi.fn((bytes: Uint8Array | number[], kind: string) => {
        if (kind === "docx") throw new Error("unexpected object");
        return JSON.stringify({ bytes: Array.from(bytes), kind });
      }),
    });
    const pdfEngine = makeFakePdfEngine({
      extract_pdf_text: vi.fn(() => {
        throw "PDF corrupto";
      }),
    });
    const matchEngine = makeFakeMatchEngine();

    const client = createWasmWorkerClient({
      hasWorker: () => false,
      loadFallbackCvEngine: async () => cvEngine,
      loadFallbackPdfEngine: async () => pdfEngine,
      loadFallbackMatchEngine: async () => matchEngine,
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

  it("lazily isolates match, CV, and PDF WASM modules per operation in fallback mode", async () => {
    const loadMatch = vi.fn(async () => makeFakeMatchEngine());
    const loadCv = vi.fn(async () => makeFakeCvEngine());
    const loadPdf = vi.fn(async () => makeFakePdfEngine());

    const rankOnlyClient = createWasmWorkerClient({
      hasWorker: () => false,
      loadFallbackMatchEngine: loadMatch,
      loadFallbackCvEngine: loadCv,
      loadFallbackPdfEngine: loadPdf,
    });

    await rankOnlyClient.rank("{}", "[]");
    expect(loadMatch).toHaveBeenCalledTimes(1);
    expect(loadCv).not.toHaveBeenCalled();
    expect(loadPdf).not.toHaveBeenCalled();

    loadMatch.mockClear();
    loadCv.mockClear();
    loadPdf.mockClear();

    const cvOnlyClient = createWasmWorkerClient({
      hasWorker: () => false,
      loadFallbackMatchEngine: loadMatch,
      loadFallbackCvEngine: loadCv,
      loadFallbackPdfEngine: loadPdf,
    });

    await cvOnlyClient.cvSections(new Uint8Array([1, 2]), "txt");
    await cvOnlyClient.parseCv(new Uint8Array([3, 4]), "docx");
    expect(loadCv).toHaveBeenCalledTimes(2);
    expect(loadMatch).not.toHaveBeenCalled();
    expect(loadPdf).not.toHaveBeenCalled();
  });

  it("extracts PDF text via cw_pdf_wasm, forwards UTF-8 bytes as txt to cw_cv_wasm, and maps PDF errors", async () => {
    const extractedText = "FORMACIÓN\nGrado en Economía — SQL y Python";
    const expectedUtf8 = new TextEncoder().encode(extractedText);
    const parseCvMock = vi.fn(() => JSON.stringify({ skills: ["SQL", "Python"] }));
    const cvSectionsMock = vi.fn(() => JSON.stringify({ education: "Grado en Economía" }));
    const extractPdfTextMock = vi.fn(() => extractedText);

    const loadCv = vi.fn(async () =>
      makeFakeCvEngine({ parse_cv: parseCvMock, cv_sections: cvSectionsMock }),
    );
    const loadPdf = vi.fn(async () => makeFakePdfEngine({ extract_pdf_text: extractPdfTextMock }));

    const client = createWasmWorkerClient({
      hasWorker: () => false,
      loadFallbackCvEngine: loadCv,
      loadFallbackPdfEngine: loadPdf,
    });

    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
    await expect(client.parseCv(pdfBytes, "pdf")).resolves.toBe(
      JSON.stringify({ skills: ["SQL", "Python"] }),
    );
    expect(loadPdf).toHaveBeenCalledTimes(1);
    expect(loadCv).toHaveBeenCalledTimes(1);
    expect(extractPdfTextMock).toHaveBeenCalledWith(pdfBytes);
    expect(parseCvMock).toHaveBeenCalledWith(expectedUtf8, "txt");

    await expect(client.cvSections(pdfBytes, "pdf")).resolves.toBe(
      JSON.stringify({ education: "Grado en Economía" }),
    );
    expect(cvSectionsMock).toHaveBeenCalledWith(expectedUtf8, "txt");

    // Encrypted and unreadable PDF errors propagate with CvError phrasing for mapWasmError.
    extractPdfTextMock.mockImplementationOnce(() => {
      throw "could not read the Pdf file: encrypted document";
    });
    const encryptedErr = await client.parseCv(pdfBytes, "pdf").catch((e: unknown) => e);
    expect(mapWasmError(encryptedErr, "cv")).toContain("contraseña o cifrado");

    extractPdfTextMock.mockImplementationOnce(() => {
      throw "could not read the Pdf file: invalid file header";
    });
    const unreadableErr = await client.cvSections(pdfBytes, "pdf").catch((e: unknown) => e);
    expect(mapWasmError(unreadableErr, "cv")).toContain("dañado o usa un formato no compatible");
  });

  it("falls back to main-thread WASM when Worker constructor throws", async () => {
    const matchEngine = makeFakeMatchEngine();
    const loadCv = vi.fn(async () => makeFakeCvEngine());
    const client = createWasmWorkerClient({
      hasWorker: () => true,
      createWorker: () => {
        throw new Error("CSP blocked worker");
      },
      loadFallbackMatchEngine: async () => matchEngine,
      loadFallbackCvEngine: loadCv,
    });

    await expect(client.rank("{}", "[]")).resolves.toBe(
      JSON.stringify([{ index: 0, score: 10, reasons: [] }]),
    );
    expect(matchEngine.rank).toHaveBeenCalledWith("{}", "[]");
    expect(loadCv).not.toHaveBeenCalled();
  });

  it("supersedes older rank calls in fallback mode while engine is still loading", async () => {
    let resolveEngine!: (engine: MatchWasmEngine) => void;
    const enginePromise = new Promise<MatchWasmEngine>((resolve) => {
      resolveEngine = resolve;
    });
    const matchEngine = makeFakeMatchEngine({
      rank: vi.fn((profileJson: string) => `ranked:${profileJson}`),
    });

    const client = createWasmWorkerClient({
      hasWorker: () => false,
      loadFallbackMatchEngine: () => enginePromise,
    });

    const r1 = client.rank('{"v":1}', "[]");
    const r2 = client.rank('{"v":2}', "[]");
    resolveEngine(matchEngine);

    await expect(r1).rejects.toBeInstanceOf(SupersededRequestError);
    await expect(r2).resolves.toBe('ranked:{"v":2}');
    expect(matchEngine.rank).toHaveBeenCalledTimes(1);
    expect(matchEngine.rank).toHaveBeenCalledWith('{"v":2}', "[]");
  });
});
