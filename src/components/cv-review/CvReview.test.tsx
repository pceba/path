import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DynamicModuleState } from "@/components/ui/useDynamicModule";
import type { IndustryOption } from "@/lib/cv-review/industries";
import type { Review } from "@/lib/cv-review/review";
import type { SavedReview } from "@/lib/cv-review/saved";

const mockUseDynamicModule = vi.fn();
const mockUseHydrated = vi.fn(() => false);
const mockLoadSavedReviews = vi.fn<() => SavedReview[]>(() => []);
const mockToast = vi.fn();

vi.mock("@/components/ui/useDynamicModule", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui/useDynamicModule")>();
  return {
    ...actual,
    useDynamicModule: (...args: unknown[]) => mockUseDynamicModule(...args),
  };
});

vi.mock("@/lib/browser/use-hydrated", () => ({
  useHydrated: () => mockUseHydrated(),
}));

vi.mock("@/components/cv-review/useSavedReviews", () => ({
  useSavedReviews: () => (mockUseHydrated() ? mockLoadSavedReviews() : []),
}));

vi.mock("@/lib/cv-review/saved", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/cv-review/saved")>();
  return {
    ...actual,
    loadSavedReviews: () => mockLoadSavedReviews(),
  };
});

vi.mock("@/components/ui/Toast", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui/Toast")>();
  return {
    ...actual,
    toast: (...args: unknown[]) => mockToast(...args),
  };
});

import {
  copyReviewMarkdown,
  CvReview,
  downloadReviewMarkdown,
  PayloadPreviewFallback,
} from "./CvReview";

function makeState<T>(overrides: Partial<DynamicModuleState<T>> = {}): DynamicModuleState<T> {
  return {
    status: "idle",
    value: null,
    error: null,
    retry: vi.fn(),
    ...overrides,
  };
}

const SAMPLE_INDUSTRY: IndustryOption = {
  slug: "consultoria",
  title: "Consultoría",
  line: "Estrategia y negocio.",
  live: true,
  guide: [
    {
      slug: "hub",
      title: "Consultoría",
      href: "/industrias/consultoria",
      summary: "Resumen del sector.",
    },
    {
      slug: "cv-y-carta",
      title: "CV y carta",
      href: "/preparacion/cv",
      summary: "Guía de CV y carta.",
    },
  ],
};

const SAMPLE_REVIEW: Review = {
  summary: "Base sólida; cuantifica dos logros.",
  sections: [
    {
      id: "education",
      level: "good",
      comment: "Formación clara.",
      fixes: [],
      guide: "hub",
    },
  ],
  nextSteps: ["Cuantifica resultados"],
};

const SAMPLE_SAVED: SavedReview = {
  id: "saved-1",
  industry: "consultoria",
  savedAt: "2026-12-30T10:00:00.000Z",
  review: SAMPLE_REVIEW,
};

describe("CvReview lazy modules", () => {
  beforeEach(() => {
    mockUseDynamicModule.mockReset();
    mockUseHydrated.mockReset().mockReturnValue(false);
    mockLoadSavedReviews.mockReset().mockReturnValue([]);
    mockToast.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("defers KeyStep, payload, and ReviewResult loaders on initial render without CV or saved reviews", () => {
    mockUseDynamicModule
      // 1st call: KeyStep
      .mockReturnValueOnce(makeState({ status: "idle" }))
      // 2nd call: payload + redact
      .mockReturnValueOnce(makeState({ status: "idle" }))
      // 3rd call: ReviewResult
      .mockReturnValueOnce(makeState({ status: "idle" }));

    const out = renderToStaticMarkup(<CvReview industries={[SAMPLE_INDUSTRY]} />);
    expect(out).toContain("Aquí aparecerá tu revisión");
    expect(mockUseDynamicModule).toHaveBeenCalledTimes(3);
    expect(mockUseDynamicModule.mock.calls[0]?.[1]).toEqual({ enabled: false });
    expect(mockUseDynamicModule.mock.calls[1]?.[1]).toEqual({ enabled: false });
    expect(mockUseDynamicModule.mock.calls[2]?.[1]).toEqual({ enabled: false });
  });

  it("enables ReviewResult after hydration for saved reviews and shows Spanish loading status", () => {
    mockUseHydrated.mockReturnValue(true);
    mockLoadSavedReviews.mockReturnValue([SAMPLE_SAVED]);
    mockUseDynamicModule
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "loading" }));

    const out = renderToStaticMarkup(<CvReview industries={[SAMPLE_INDUSTRY]} />);
    expect(mockUseDynamicModule.mock.calls[0]?.[1]).toEqual({ enabled: false });
    expect(mockUseDynamicModule.mock.calls[1]?.[1]).toEqual({ enabled: false });
    expect(mockUseDynamicModule.mock.calls[2]?.[1]).toEqual({ enabled: true });
    expect(out).toContain('role="status"');
    expect(out).toContain("Cargando resultado de la revisión...");
    expect(out).not.toMatch(/class="[^"]*alert[^"]*"/);
  });

  it("renders a Spanish alert Notice and Reintentar when ReviewResult chunk fails to load", () => {
    mockUseHydrated.mockReturnValue(true);
    mockLoadSavedReviews.mockReturnValue([SAMPLE_SAVED]);
    mockUseDynamicModule
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "error", error: new Error("ChunkLoadError") }));

    const out = renderToStaticMarkup(<CvReview industries={[SAMPLE_INDUSTRY]} />);
    expect(out).toMatch(/class="[^"]*alert[^"]*"/);
    expect(out).toContain("No se ha podido cargar el resultado de la revisión.");
    expect(out).toContain("Reintentar");
  });

  it("renders the loaded ReviewResult component once the chunk is ready", () => {
    const FakeReviewResult = () => <div data-testid="fake-review-result">Resultado listo</div>;
    mockUseHydrated.mockReturnValue(true);
    mockLoadSavedReviews.mockReturnValue([SAMPLE_SAVED]);
    mockUseDynamicModule
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "idle" }))
      .mockReturnValueOnce(makeState({ status: "ready", value: FakeReviewResult }));

    const out = renderToStaticMarkup(<CvReview industries={[SAMPLE_INDUSTRY]} />);
    expect(out).toContain("Resultado listo");
  });

  it("renders Spanish loading and retry states for the payload preview chunk", () => {
    const loadingOut = renderToStaticMarkup(
      <PayloadPreviewFallback status="loading" onRetry={vi.fn()} />,
    );
    expect(loadingOut).toContain('role="status"');
    expect(loadingOut).toContain("Preparando la vista previa del envío...");

    const errorOut = renderToStaticMarkup(
      <PayloadPreviewFallback status="error" onRetry={vi.fn()} />,
    );
    expect(errorOut).toMatch(/class="[^"]*alert[^"]*"/);
    expect(errorOut).toContain("No se ha podido preparar la vista previa del envío.");
    expect(errorOut).toContain("Reintentar");
  });

  it("handles export dynamic import rejection on copy and download without throwing", async () => {
    vi.stubGlobal("navigator", {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    const exportInput = {
      review: SAMPLE_REVIEW,
      industryTitle: SAMPLE_INDUSTRY.title,
      savedAt: SAMPLE_SAVED.savedAt,
    };

    const copied = await copyReviewMarkdown(exportInput, () =>
      Promise.reject(new Error("ChunkLoadError")),
    );
    expect(copied).toBe(false);
    expect(mockToast).toHaveBeenCalledWith(
      "No se ha podido copiar al portapapeles. Prueba con «Descargar (.md)».",
    );

    const downloaded = await downloadReviewMarkdown(exportInput, SAMPLE_INDUSTRY.slug, () =>
      Promise.reject(new Error("ChunkLoadError")),
    );
    expect(downloaded).toBe(false);
    expect(mockToast).toHaveBeenCalledWith("No se ha podido descargar el archivo.");
  });

  it("keeps CvReview.tsx free of static imports for deferred modules and barrel @/lib/byok", () => {
    const cvReviewPath = path.resolve(process.cwd(), "src/components/cv-review/CvReview.tsx");
    const source = fs.readFileSync(cvReviewPath, "utf8");

    // No barrel import from @/lib/byok or static import from @/lib/byok/chat
    expect(source).not.toMatch(/^\s*import\s+.*from\s+["']@\/lib\/byok["']/m);
    expect(source).not.toMatch(/^\s*import\s+.*from\s+["']@\/lib\/byok\/chat["']/m);
    // No static imports from KeyStep, payload, redact, or ReviewResult
    expect(source).not.toMatch(/^\s*import\s+.*from\s+["']@\/components\/byok\/KeyStep["']/m);
    expect(source).not.toMatch(/^\s*import\s+.*from\s+["']@\/lib\/cv-review\/payload["']/m);
    expect(source).not.toMatch(/^\s*import\s+.*from\s+["']@\/lib\/cv-review\/redact["']/m);
    expect(source).not.toMatch(/^\s*import\s+.*from\s+["']\.\/ReviewResult["']/m);
    // Only type-only imports from review and export
    expect(source).not.toMatch(
      /^\s*import\s+(?!type\b).*from\s+["']@\/lib\/cv-review\/review["']/m,
    );
    expect(source).not.toMatch(
      /^\s*import\s+(?!type\b).*from\s+["']@\/lib\/cv-review\/export["']/m,
    );
  });

  it("keeps sections.ts free of payload, redaction, and prompt imports", () => {
    const sectionsPath = path.resolve(process.cwd(), "src/lib/cv-review/sections.ts");
    const source = fs.readFileSync(sectionsPath, "utf8");
    expect(source).not.toMatch(/^\s*import\b/m);
    expect(source).not.toMatch(/\bimport\s*\(/);
    expect(source).not.toMatch(/prompts\//);
    expect(source).not.toMatch(/redact/);
    expect(source).not.toMatch(/payload/);
  });
});
