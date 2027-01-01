import { describe, expect, it } from "vitest";
import type { Posting } from "@/lib/postings/types";
import {
  buildAlertsHref,
  buildHref,
  filterByIndustries,
  isCompanyBoard,
  isNew,
  orderByRanking,
  postingToApplication,
  searchPostings,
} from "./logic";

const base = {
  source: "greenhouse",
  external_id: "1",
  source_url: "https://boards.example/1",
  company: "Acme",
  title: "Analista Junior",
  location: "Madrid, España",
  city: "Madrid",
  remote: false,
  level: "junior",
  industry: "consulting",
  posted_at: null,
  id: "a",
  first_seen_at: "2026-11-28T00:00:00Z",
} as unknown as Posting;
const mk = (o: Partial<Posting>): Posting => ({ ...base, ...o });

describe("isNew", () => {
  const now = Date.parse("2026-11-30T00:00:00Z");
  it("is true under 3 days and false after", () => {
    expect(isNew(mk({ first_seen_at: "2026-11-28T12:00:00Z" }), now)).toBe(true);
    expect(isNew(mk({ first_seen_at: "2026-11-27T00:00:00Z" }), now)).toBe(false);
    expect(isNew(mk({ first_seen_at: "garbage" }), now)).toBe(false);
  });
});

describe("searchPostings", () => {
  const list = [mk({ id: "1" }), mk({ id: "2", company: "Banco Ñandú", title: "Becario Riesgos" })];
  it("matches every word, ignoring accents and case", () => {
    expect(searchPostings(list, "nandu riesgos").map((p) => p.id)).toEqual(["2"]);
    expect(searchPostings(list, "espana junior").map((p) => p.id)).toEqual(["1"]);
    expect(searchPostings(list, "  ")).toHaveLength(2);
  });
});

describe("orderByRanking", () => {
  it("follows the ranking and appends the rest", () => {
    const list = [mk({ id: "a" }), mk({ id: "b" }), mk({ id: "c" })];
    const out = orderByRanking(list, [{ index: 2 }, { index: 2 }, { index: 9 }, { index: 0 }]);
    expect(out.map((p) => p.id)).toEqual(["c", "a", "b"]);
  });
});

describe("filterByIndustries", () => {
  const list = [
    mk({ id: "1", industry: "consulting" }),
    mk({ id: "2", industry: "ai" }),
    mk({ id: "3", industry: "investment-banking" }),
  ];
  it("filters postings matching any of the saved sectors", () => {
    expect(filterByIndustries(list, ["consulting", "investment-banking"]).map((p) => p.id)).toEqual(
      ["1", "3"],
    );
    expect(filterByIndustries(list, ["big-law"])).toEqual([]);
    expect(filterByIndustries(list, [])).toHaveLength(3);
  });
});

describe("buildHref", () => {
  it("keeps only set values", () => {
    expect(buildHref({})).toBe("/ofertas");
    expect(buildHref({ industry: "ai", remote: true, q: " sql ", sort: "encaje" })).toBe(
      "/ofertas?industria=ai&remoto=1&q=sql&orden=encaje",
    );
  });
  it("carries the «Guardadas» filter and leaves it out when off", () => {
    expect(buildHref({ saved: true })).toBe("/ofertas?guardadas=1");
    expect(buildHref({ saved: true, level: "intern" })).toBe("/ofertas?nivel=intern&guardadas=1");
    expect(buildHref({ saved: false })).toBe("/ofertas");
  });
  it("carries mis_sectores=1 only when no single industry overrides it", () => {
    expect(buildHref({ mySectors: true })).toBe("/ofertas?mis_sectores=1");
    expect(buildHref({ mySectors: true, level: "junior" })).toBe(
      "/ofertas?mis_sectores=1&nivel=junior",
    );
    expect(buildHref({ mySectors: true, industry: "ai" })).toBe("/ofertas?industria=ai");
    expect(buildHref({ mySectors: false })).toBe("/ofertas");
  });
});

describe("buildAlertsHref", () => {
  it("returns clean /alertas when no search filters are active", () => {
    expect(buildAlertsHref({})).toBe("/alertas");
    expect(buildAlertsHref({ q: "   " })).toBe("/alertas");
  });

  it("maps industry, city, remote, and trimmed keywords into /alertas query params", () => {
    expect(
      buildAlertsHref({
        industry: "consulting",
        city: "Madrid",
        remote: true,
        q: "  analista  ",
      }),
    ).toBe("/alertas?origen=ofertas&industria=consultoria&ciudad=Madrid&remoto=1&puesto=analista");
  });

  it("maps level label to puesto when q is empty and prefers q when both are present", () => {
    expect(buildAlertsHref({ industry: "ai", level: "intern" })).toBe(
      "/alertas?origen=ofertas&industria=inteligencia-artificial&puesto=Pr%C3%A1cticas+%2F+becario",
    );
    expect(buildAlertsHref({ level: "junior", q: "data analyst" })).toBe(
      "/alertas?origen=ofertas&puesto=data+analyst",
    );
  });

  it("caps puesto at 80 characters and drops invalid cities", () => {
    const longQuery = "a".repeat(100);
    const href = buildAlertsHref({ city: "Atlantis", q: longQuery });
    const parsed = new URL(href, "https://path.local");
    expect(parsed.searchParams.get("origen")).toBe("ofertas");
    expect(parsed.searchParams.get("ciudad")).toBeNull();
    expect(parsed.searchParams.get("puesto")).toBe("a".repeat(80));
  });
});

describe("postingToApplication", () => {
  it("creates a valid 'interes' entry with the original link", () => {
    const a = postingToApplication(mk({}));
    expect(a).toMatchObject({
      firm: "Acme",
      role: "Analista Junior",
      stage: "interes",
      industry: "consulting",
      url: "https://boards.example/1",
    });
    expect(a.id).toBeTruthy();
  });
});

describe("isCompanyBoard", () => {
  it("is false for aggregators", () => {
    expect(isCompanyBoard({ source: "adzuna" })).toBe(false);
    expect(isCompanyBoard({ source: "lever" })).toBe(true);
  });
});
