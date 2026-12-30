import { beforeEach, describe, expect, it, vi } from "vitest";

const mockInit = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockCvSections = vi.fn<(bytes: Uint8Array, kind: string) => string>();

vi.mock("@/lib/wasm/cw_wasm", () => ({
  default: mockInit,
  cv_sections: mockCvSections,
  parse_cv: vi.fn(),
  rank: vi.fn(),
}));

describe("cv-review engine error mapping", () => {
  beforeEach(() => {
    vi.resetModules();
    mockInit.mockReset().mockResolvedValue(undefined);
    mockCvSections.mockReset();
  });

  it("maps Rust CvError strings from cv_sections into Spanish WasmUserError", async () => {
    mockCvSections.mockImplementation(() => {
      throw "could not read the Docx file: not a Word document (no word/document.xml)";
    });
    const { WasmUserError } = await import("@/lib/cv-wasm-errors");
    const { readCvSections } = await import("./engine");
    const err = await readCvSections(new Uint8Array([1, 2]), "docx").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(WasmUserError);
    expect((err as Error).message).toContain("Word (.docx)");
    expect((err as Error).message).not.toContain("word/document.xml");
  });

  it("maps WASM load fetch failures into Spanish network-recovery copy and resets the failed loader", async () => {
    mockInit.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    mockCvSections.mockReturnValue(
      JSON.stringify({
        education: "Grado",
        experience: "",
        skills: "",
        languages: "",
        other: "",
      }),
    );

    const { WasmUserError } = await import("@/lib/cv-wasm-errors");
    const { sectionsFromText } = await import("./engine");
    const err = await sectionsFromText("Grado en Economía").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(WasmUserError);
    expect((err as Error).message).toContain("conexión");
    expect((err as Error).message).not.toMatch(/failed to fetch/i);

    // Second call retries after loadEngine cleared its rejected promise.
    await expect(sectionsFromText("Grado en Economía")).resolves.toMatchObject({
      education: "Grado",
    });
  });
});
