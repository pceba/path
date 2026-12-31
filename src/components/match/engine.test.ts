import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Posting } from "@/lib/generated/Posting";
import type { Profile } from "@/lib/generated/Profile";
import { EMPTY_PROFILE } from "./profile-store";

const mockInit = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockRank = vi.fn<(profileJson: string, postingsJson: string) => string>();
const mockCvInit = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockParseCv = vi.fn<(bytes: Uint8Array, kind: string) => string>();
const mockPdfInit = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
const mockExtractPdfText = vi.fn<(bytes: Uint8Array) => string>();

vi.mock("@/lib/wasm/cw_match_wasm", () => ({
  default: mockInit,
  rank: mockRank,
}));

vi.mock("@/lib/wasm/cw_cv_wasm", () => ({
  default: mockCvInit,
  parse_cv: mockParseCv,
  cv_sections: vi.fn(),
}));

vi.mock("@/lib/wasm/cw_pdf_wasm", () => ({
  default: mockPdfInit,
  extract_pdf_text: mockExtractPdfText,
}));

function makePosting(overrides: Partial<Posting> = {}): Posting {
  return {
    source: "greenhouse",
    external_id: "1",
    source_url: "https://example.com/1",
    company: "Acme",
    title: "Analyst",
    location: "Madrid, Spain",
    city: "Madrid",
    remote: false,
    level: "analyst",
    industry: "consulting",
    posted_at: null,
    ...overrides,
  };
}

describe("hasActiveCriteria", () => {
  it("is false for EMPTY_PROFILE and for languages/education only", async () => {
    const { hasActiveCriteria } = await import("./engine");
    expect(hasActiveCriteria(EMPTY_PROFILE)).toBe(false);
    expect(
      hasActiveCriteria({
        ...EMPTY_PROFILE,
        languages: ["Inglés"],
        education: ["Grado en Economía"],
      }),
    ).toBe(false);
  });

  it("is true when any ranking criterion is set", async () => {
    const { hasActiveCriteria } = await import("./engine");
    expect(hasActiveCriteria({ ...EMPTY_PROFILE, industries: ["consulting"] })).toBe(true);
    expect(hasActiveCriteria({ ...EMPTY_PROFILE, roles: ["analyst"] })).toBe(true);
    expect(hasActiveCriteria({ ...EMPTY_PROFILE, skills: ["SQL"] })).toBe(true);
    expect(hasActiveCriteria({ ...EMPTY_PROFILE, locations: ["Madrid"] })).toBe(true);
    expect(hasActiveCriteria({ ...EMPTY_PROFILE, remote: "remote" })).toBe(true);
    expect(hasActiveCriteria({ ...EMPTY_PROFILE, remote: "onsite" })).toBe(true);
  });
});

describe("rankPostings", () => {
  beforeEach(() => {
    vi.resetModules();
    mockInit.mockClear();
    mockCvInit.mockClear();
    mockPdfInit.mockClear();
    mockRank.mockReset();
    mockParseCv.mockReset();
    mockExtractPdfText.mockReset();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns [] without loading WASM when postings is empty", async () => {
    const { rankPostings } = await import("./engine");
    const active: Profile = { ...EMPTY_PROFILE, skills: ["SQL"] };
    await expect(rankPostings(active, [])).resolves.toEqual([]);
    expect(mockInit).not.toHaveBeenCalled();
    expect(mockRank).not.toHaveBeenCalled();
  });

  it("returns neutral score 51 with cw-match tie-break order without loading WASM for empty profile", async () => {
    const { rankPostings } = await import("./engine");
    const postings: Posting[] = [
      makePosting({ external_id: "undated-0", posted_at: null }),
      makePosting({ external_id: "older", posted_at: "2026-04-01T10:00:00Z" }),
      makePosting({ external_id: "same-a", posted_at: "2026-04-05T12:00:00Z" }),
      makePosting({ external_id: "newest", posted_at: "2026-04-10T08:00:00+02:00" }),
      makePosting({ external_id: "same-b", posted_at: "2026-04-05T14:00:00+02:00" }),
      makePosting({ external_id: "undated-5", posted_at: null }),
    ];

    const ranked = await rankPostings(EMPTY_PROFILE, postings);

    expect(mockInit).not.toHaveBeenCalled();
    expect(mockRank).not.toHaveBeenCalled();
    expect(ranked).toEqual([
      { index: 3, score: 51, reasons: [] }, // newest (2026-04-10T06:00Z)
      { index: 2, score: 51, reasons: [] }, // same-a (2026-04-05T12:00Z, index 2)
      { index: 4, score: 51, reasons: [] }, // same-b (2026-04-05T12:00Z, index 4)
      { index: 1, score: 51, reasons: [] }, // older (2026-04-01T10:00Z)
      { index: 0, score: 51, reasons: [] }, // undated-0 (index 0)
      { index: 5, score: 51, reasons: [] }, // undated-5 (index 5)
    ]);
  });

  it("memoizes JSON.stringify(postings) by array reference across repeated active calls", async () => {
    const { rankPostings } = await import("./engine");
    const postings: Posting[] = [
      makePosting({ external_id: "1", title: "Data Analyst", posted_at: "2026-04-01T10:00:00Z" }),
      makePosting({ external_id: "2", title: "Consultant", posted_at: "2026-04-02T10:00:00Z" }),
    ];
    mockRank.mockReturnValue(
      JSON.stringify([
        { index: 0, score: 85, reasons: ["Puesto: analyst"] },
        { index: 1, score: 51, reasons: [] },
      ]),
    );

    const stringifySpy = vi.spyOn(JSON, "stringify");
    const profileA: Profile = { ...EMPTY_PROFILE, roles: ["analyst"] };
    const profileB: Profile = { ...EMPTY_PROFILE, roles: ["analyst"], skills: ["SQL"] };

    const first = await rankPostings(profileA, postings);
    const second = await rankPostings(profileB, postings);

    expect(mockInit).toHaveBeenCalledTimes(1);
    expect(mockCvInit).not.toHaveBeenCalled();
    expect(mockRank).toHaveBeenCalledTimes(2);
    expect(first[0]?.score).toBe(85);
    expect(second[0]?.score).toBe(85);

    const postingsStringifyCalls = stringifySpy.mock.calls.filter(([arg]) => arg === postings);
    expect(postingsStringifyCalls).toHaveLength(1);
  });

  it("maps parseCv Rust errors and WASM load errors to Spanish WasmUserError", async () => {
    const { WasmUserError } = await import("@/lib/cv-wasm-errors");
    const { parseCv } = await import("./engine");

    mockExtractPdfText.mockImplementationOnce(() => {
      throw "could not read the Pdf file: invalid file header";
    });
    const pdfErr = await parseCv(new Uint8Array([0, 1]), "pdf").catch((e: unknown) => e);
    expect(pdfErr).toBeInstanceOf(WasmUserError);
    expect((pdfErr as Error).message).toContain("PDF");
    expect((pdfErr as Error).message).not.toContain("invalid file header");
  });

  it("maps rankPostings WASM load errors to Spanish with retry guidance and recovers on retry", async () => {
    const { WasmUserError } = await import("@/lib/cv-wasm-errors");
    const { rankPostings } = await import("./engine");
    const postings: Posting[] = [makePosting({ external_id: "1" })];
    const active: Profile = { ...EMPTY_PROFILE, skills: ["SQL"] };

    mockInit.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const rankErr = await rankPostings(active, postings).catch((e: unknown) => e);
    expect(rankErr).toBeInstanceOf(WasmUserError);
    expect((rankErr as Error).message).toContain("Reintentar");
    expect((rankErr as Error).message).not.toMatch(/failed to fetch/i);

    mockRank.mockReturnValueOnce(JSON.stringify([{ index: 0, score: 80, reasons: [] }]));
    await expect(rankPostings(active, postings)).resolves.toEqual([
      { index: 0, score: 80, reasons: [] },
    ]);
  });
});
