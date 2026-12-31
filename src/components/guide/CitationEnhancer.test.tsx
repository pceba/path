import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  applyCiteVisibility,
  ARTICLE_ID,
  CitationEnhancer,
  CitationsToggle,
  CITES_STORAGE_KEY,
  computePreviewPosition,
  readCitePref,
  readSourcePreview,
  writeCitePref,
} from "./CitationEnhancer";

function makeMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

function makeFakeArticle() {
  const attrs = new Map<string, string>();
  const article = {
    getAttribute: (name: string) => attrs.get(name) ?? null,
    setAttribute: (name: string, value: string) => {
      attrs.set(name, value);
    },
    removeAttribute: (name: string) => {
      attrs.delete(name);
    },
  };
  const doc = {
    getElementById: (id: string) =>
      id === ARTICLE_ID ? (article as unknown as HTMLElement) : null,
  };
  return { article, doc };
}

function makeFakeSourceDoc(
  entries: Record<string, { n?: string; title: string; href: string; meta?: string }>,
) {
  return {
    getElementById: (id: string) => {
      const entry = entries[id];
      if (!entry) return null;
      return {
        getAttribute: (attr: string) => (attr === "data-n" ? (entry.n ?? null) : null),
        querySelector: (sel: string) => {
          if (sel === "a") {
            return {
              textContent: entry.title,
              getAttribute: (attr: string) => (attr === "href" ? entry.href : null),
            };
          }
          if (sel === "span" && entry.meta !== undefined) {
            return { textContent: entry.meta };
          }
          return null;
        },
      } as unknown as HTMLElement;
    },
  };
}

describe("CitationsToggle SSR and localStorage preference", () => {
  it("renders visible-by-default SSR markup without aria-pressed and with clean Spanish copy", () => {
    const html = renderToStaticMarkup(<CitationsToggle />);
    expect(html).toContain('type="button"');
    expect(html).not.toContain("aria-pressed");
    expect(html).not.toContain("data-hidden");
    expect(html).toContain("Ocultar citas");
    expect(html).not.toMatch(/[—·]/);
  });

  it("defaults to visible when storage is empty, invalid, or throws", () => {
    expect(readCitePref(makeMemoryStorage())).toBe("visible");
    expect(readCitePref(makeMemoryStorage({ [CITES_STORAGE_KEY]: "unexpected" }))).toBe("visible");
    expect(
      readCitePref({
        getItem: () => {
          throw new Error("blocked");
        },
      }),
    ).toBe("visible");
  });

  it("persists and restores hidden/visible preference under path:guide-cites", () => {
    const storage = makeMemoryStorage();
    writeCitePref("hidden", storage);
    expect(storage.dump()).toEqual({ "path:guide-cites": "hidden" });
    expect(readCitePref(storage)).toBe("hidden");

    writeCitePref("visible", storage);
    expect(readCitePref(storage)).toBe("visible");
  });

  it("swallows storage write errors cleanly", () => {
    expect(() =>
      writeCitePref("hidden", {
        setItem: () => {
          throw new Error("quota");
        },
      }),
    ).not.toThrow();
  });

  it("toggles data-cites='hidden' on #guia-articulo", () => {
    const { article, doc } = makeFakeArticle();
    expect(applyCiteVisibility("hidden", doc)).toBe(true);
    expect(article.getAttribute("data-cites")).toBe("hidden");

    expect(applyCiteVisibility("visible", doc)).toBe(true);
    expect(article.getAttribute("data-cites")).toBeNull();
  });
});

describe("CitationEnhancer preview extraction and positioning", () => {
  it("renders a closed tooltip shell on SSR with no em dashes or middle dots", () => {
    const html = renderToStaticMarkup(<CitationEnhancer />);
    expect(html).toContain('role="tooltip"');
    expect(html).toContain('data-open="false"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toMatch(/[—·]/);
  });

  it("reads title, publisher/meta and number from the matching #fuente-N DOM entry", () => {
    const doc = makeFakeSourceDoc({
      "fuente-23": {
        n: "23",
        title: "Informe anual de la consultoría en España 2025",
        href: "https://www.consultoras.org/informe-2025",
        meta: "AEC, consultado 15 nov 2026",
      },
      "fuente-4": {
        title: "Guía de carreras de consultoría",
        href: "https://www.ie.edu/careers/consulting",
      },
    });

    expect(readSourcePreview("fuente-23", doc)).toEqual({
      id: "fuente-23",
      number: "23",
      title: "Informe anual de la consultoría en España 2025",
      meta: "AEC, consultado 15 nov 2026",
    });

    // Falls back to hostname and id suffix when meta and data-n are absent.
    expect(readSourcePreview("fuente-4", doc)).toEqual({
      id: "fuente-4",
      number: "4",
      title: "Guía de carreras de consultoría",
      meta: "ie.edu",
    });

    // Rejects non-source ids and missing items.
    expect(readSourcePreview("otra-cosa", doc)).toBeNull();
    expect(readSourcePreview("fuente-999", doc)).toBeNull();
  });

  it("positions preview above the citation when space permits and clamps inside viewport", () => {
    // Comfortable desktop viewport (1440x900)
    const desktop = computePreviewPosition(
      { top: 320, bottom: 336, left: 600, right: 622, width: 22, height: 16 },
      { width: 300, height: 96 },
      { width: 1440, height: 900 },
    );
    expect(desktop.placement).toBe("above");
    expect(desktop.top).toBe(216);
    expect(desktop.left).toBe(461);

    // Near top header: flips below the citation
    const nearTop = computePreviewPosition(
      { top: 90, bottom: 106, left: 400, right: 422, width: 22, height: 16 },
      { width: 300, height: 96 },
      { width: 1440, height: 900 },
    );
    expect(nearTop.placement).toBe("below");
    expect(nearTop.top).toBe(114);

    // Mobile 375x812 near right edge: clamped within 12px margin
    const mobileRight = computePreviewPosition(
      { top: 360, bottom: 376, left: 345, right: 365, width: 20, height: 16 },
      { width: 320, height: 104 },
      { width: 375, height: 812 },
    );
    expect(mobileRight.left).toBeGreaterThanOrEqual(12);
    expect(mobileRight.left + 320).toBeLessThanOrEqual(375 - 12);
    expect(mobileRight.placement).toBe("above");

    // Mobile 375x812 near left edge: clamped to 12px margin
    const mobileLeft = computePreviewPosition(
      { top: 360, bottom: 376, left: 4, right: 24, width: 20, height: 16 },
      { width: 320, height: 104 },
      { width: 375, height: 812 },
    );
    expect(mobileLeft.left).toBe(12);
  });
});
