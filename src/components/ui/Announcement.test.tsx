import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Announcement } from "./Announcement";
import { ROUTES } from "./site-data";

const usePathnameMock = vi.fn<() => string | null>();

vi.mock("next/navigation", () => ({
  usePathname: () => usePathnameMock(),
}));

const renderAnnouncement = () => renderToStaticMarkup(<Announcement />);

describe("Announcement", () => {
  afterEach(() => {
    usePathnameMock.mockReset();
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
      expect(out).toContain("Tracker de candidaturas");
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
