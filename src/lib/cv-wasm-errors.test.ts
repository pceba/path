import { describe, expect, it } from "vitest";
import { mapWasmError, WasmUserError } from "./cv-wasm-errors";

const FORBIDDEN_TECHNICAL_TERMS = [
  /CvError/i,
  /lopdf/i,
  /quick_xml/i,
  /word\/document\.xml/i,
  /invalid zip archive/i,
  /failed to fetch/i,
  /networkerror/i,
  /webassembly/i,
  /wasm worker/i,
  /unknown cv file kind/i,
  /not a word document/i,
];

function expectCleanSpanish(message: string) {
  expect(message.length).toBeGreaterThan(20);
  for (const pattern of FORBIDDEN_TECHNICAL_TERMS) {
    expect(message).not.toMatch(pattern);
  }
}

describe("mapWasmError", () => {
  it("maps unknown CV file kind errors", () => {
    const msg = mapWasmError("unknown CV file kind `rtf`");
    expectCleanSpanish(msg);
    expect(msg).toContain("PDF, DOCX o TXT");
    expect(msg).toContain("pega el texto");
  });

  it("maps renamed non-DOCX zip archive errors (not a Word document)", () => {
    const msg = mapWasmError(
      "could not read the Docx file: not a Word document (no word/document.xml)",
    );
    expectCleanSpanish(msg);
    expect(msg).toContain("Word (.docx)");
    expect(msg).toContain("pega el texto");
  });

  it("maps encrypted or password-protected PDF errors from lopdf", () => {
    for (const raw of [
      "could not read the Pdf file: Decryption(InvalidPassword)",
      "could not read the Pdf file: PDF is encrypted and requires a password",
      "could not read the Pdf file: UnsupportedEncryption",
    ]) {
      const msg = mapWasmError(raw);
      expectCleanSpanish(msg);
      expect(msg).toContain("contraseña");
      expect(msg).toContain("DOCX o TXT");
    }
  });

  it("maps malformed or corrupt PDF errors from lopdf", () => {
    for (const raw of [
      "could not read the Pdf file: invalid file header",
      "could not read the Pdf file: invalid xref table",
      "could not read the Pdf file: unexpected EOF",
      "lopdf: corrupt stream",
    ]) {
      const msg = mapWasmError(raw);
      expectCleanSpanish(msg);
      expect(msg).toContain("PDF");
      expect(msg).toContain("dañado");
    }
  });

  it("maps encrypted and malformed DOCX errors from zip and quick_xml", () => {
    const encrypted = mapWasmError(
      "could not read the Docx file: Password required to decrypt file",
    );
    expectCleanSpanish(encrypted);
    expect(encrypted).toContain("DOCX");
    expect(encrypted).toContain("contraseña");

    for (const raw of [
      "could not read the Docx file: invalid Zip archive: Could not find central directory end",
      "could not read the Docx file: unsupported Zip archive: Compression method not supported",
      "could not read the Docx file: ill-formed document: expected </w:p>",
      "quick_xml: syntax error",
    ]) {
      const msg = mapWasmError(raw);
      expectCleanSpanish(msg);
      expect(msg).toContain("DOCX");
      expect(msg).toContain("dañado");
    }
  });

  it("maps unreadable TXT file errors", () => {
    const msg = mapWasmError("could not read the Txt file: unexpected error");
    expectCleanSpanish(msg);
    expect(msg).toContain("archivo de texto");
  });

  it("maps browser fetch, dynamic import, WASM instantiation, and worker errors for CV and rank contexts", () => {
    const loadErrors: unknown[] = [
      new TypeError("Failed to fetch"),
      new TypeError("NetworkError when attempting to fetch resource."),
      new TypeError("Load failed"),
      new TypeError("Failed to fetch dynamically imported module: /_next/static/chunks/cw_wasm.js"),
      new Error("Importing a module script failed."),
      new Error("WebAssembly.instantiate(): expected magic word 00 61 73 6d"),
      new Error("Response has unsupported MIME type"),
      new Error("WASM worker failed."),
      new Error("WASM worker message could not be deserialized."),
      new Error("Failed to post to WASM worker."),
      new Error("WASM engine call failed."),
      new Error("HTTP error status 503"),
      new WebAssembly.CompileError("bad wasm module"),
      new WebAssembly.LinkError("missing import"),
      new WebAssembly.RuntimeError("unreachable"),
    ];

    for (const err of loadErrors) {
      const cvMsg = mapWasmError(err, "cv");
      expectCleanSpanish(cvMsg);
      expect(cvMsg).toContain("conexión");

      const rankMsg = mapWasmError(err, "rank");
      expectCleanSpanish(rankMsg);
      expect(rankMsg).toContain("conexión");
      expect(rankMsg).toContain("Reintentar");
    }
  });

  it("maps unknown and non-Error values to context-appropriate Spanish fallbacks", () => {
    for (const unknownErr of [null, undefined, 42, {}, new Error("something unexpected")]) {
      const cvMsg = mapWasmError(unknownErr, "cv");
      expectCleanSpanish(cvMsg);
      expect(cvMsg).toContain("PDF, DOCX o TXT");

      const rankMsg = mapWasmError(unknownErr, "rank");
      expectCleanSpanish(rankMsg);
      expect(rankMsg).toContain("Reintentar");
    }
  });

  it("returns WasmUserError messages unchanged to avoid double mapping", () => {
    const existing = new WasmUserError("Mensaje ya traducido.");
    expect(mapWasmError(existing, "cv")).toBe("Mensaje ya traducido.");
    expect(mapWasmError(existing, "rank")).toBe("Mensaje ya traducido.");
  });
});
