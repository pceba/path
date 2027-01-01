import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Announcement, resolveAnnouncementDismissFallback } from "./Announcement";
import { ROUTES } from "./site-data";

const usePathnameMock = vi.fn<() => string | null>();

vi.mock("next/navigation", () => ({
  usePathname: () => usePathnameMock(),
}));

const renderAnnouncement = () => renderToStaticMarkup(<Announcement />);

describe("Announcement", () => {
  afterEach(() => {
    usePathnameMock.mockReset();
    vi.unstubAllGlobals();
  });

  it("returns null on /candidaturas, /candidaturas/, and nested tracker routes", () => {
    for (const path of [ROUTES.tracker, `${ROUTES.tracker}/`, `${ROUTES.tracker}/nueva`]) {
      usePathnameMock.mockReturnValue(path);
      expect(renderAnnouncement()).toBe("");
    }
  });

  it("renders with data-landing on / and /industrias", () => {
    for (const path of [ROUTES.home, ROUTES.industries, `${ROUTES.industries}/`]) {
      usePathnameMock.mockReturnValue(path);
      const out = renderAnnouncement();
      expect(out).toContain(`href="${ROUTES.tracker}"`);
      expect(out).toContain(">Candidaturas<");
      expect(out).not.toContain("Tracker de candidaturas");
      expect(out).not.toContain("Nuevo");
      expect(out).toContain('data-landing=""');
    }
  });

  it("renders without data-landing on non-landing routes and non-matching prefixes", () => {
    for (const path of [ROUTES.offers, `${ROUTES.tracker}-extra`, null]) {
      usePathnameMock.mockReturnValue(path);
      const out = renderAnnouncement();
      expect(out).toContain(`href="${ROUTES.tracker}"`);
      expect(out).not.toContain("data-landing");
    }
  });
});

describe("resolveAnnouncementDismissFallback", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is SSR-safe and returns null when document is undefined", () => {
    expect(resolveAnnouncementDismissFallback()).toBeNull();
  });

  it("returns the first focusable header control when present", () => {
    const brandLink = { tagName: "A", focus: vi.fn() } as unknown as HTMLElement;
    const main = { id: "contenido", focus: vi.fn() } as unknown as HTMLElement;
    const querySelector = vi.fn((selector: string) =>
      selector === "header a[href], header button:not([disabled])" ? brandLink : null,
    );
    const getElementById = vi.fn(() => main);

    vi.stubGlobal("document", { querySelector, getElementById });

    expect(resolveAnnouncementDismissFallback()).toBe(brandLink);
    expect(querySelector).toHaveBeenCalledWith("header a[href], header button:not([disabled])");
    expect(getElementById).not.toHaveBeenCalled();
  });

  it("falls back to #contenido when no header control exists and ensures tabindex=-1 if needed", () => {
    const setAttribute = vi.fn();
    const main = {
      id: "contenido",
      tabIndex: -1,
      hasAttribute: vi.fn(() => false),
      setAttribute,
      focus: vi.fn(),
    } as unknown as HTMLElement;

    vi.stubGlobal("document", {
      querySelector: vi.fn(() => null),
      getElementById: vi.fn((id: string) => (id === "contenido" ? main : null)),
    });

    expect(resolveAnnouncementDismissFallback()).toBe(main);
    expect(setAttribute).toHaveBeenCalledWith("tabindex", "-1");
  });

  it("falls back to the primary heading when neither header control nor #contenido exists", () => {
    const setAttribute = vi.fn();
    const heading = {
      tagName: "H1",
      tabIndex: -1,
      hasAttribute: vi.fn(() => false),
      setAttribute,
      focus: vi.fn(),
    } as unknown as HTMLElement;

    vi.stubGlobal("document", {
      querySelector: vi.fn((selector: string) => (selector === "main h1, h1" ? heading : null)),
      getElementById: vi.fn(() => null),
    });

    expect(resolveAnnouncementDismissFallback()).toBe(heading);
    expect(setAttribute).toHaveBeenCalledWith("tabindex", "-1");
  });
});
