import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  citiesOf,
  filterEvents,
  filterHref,
  formatRange,
  parseEventFilters,
  parseEvents,
  statusOf,
  todayInSpain,
} from "./events";
import { buildEventIcs } from "./ics";

const file = readFileSync(path.join(process.cwd(), "content", "eventos", "eventos.yaml"), "utf8");
const data = parseEvents(file);

const row = (over: Record<string, string> = {}) => {
  const base: Record<string, string> = {
    id: '"x"',
    name: '"X"',
    organiser: '"Org"',
    kind: '"feria"',
    industries: '""',
    city: '"Madrid"',
    format: '"presencial"',
    starts: "null",
    ends: "null",
    edition: '"2027"',
    note: '"n"',
    source_url: '"https://example.org/"',
    reviewed_at: '"2026-12-02"',
    next_review: '"2027-01-15"',
    ...over,
  };
  return `events:\n  - ${Object.entries(base)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n    ")}\n`;
};

describe("content/eventos/eventos.yaml", () => {
  it("has 8 to 15 entries across several industries and cities", () => {
    expect(data.events.length).toBeGreaterThanOrEqual(8);
    expect(data.events.length).toBeLessThanOrEqual(15);
    expect(new Set(data.events.flatMap((e) => e.industries)).size).toBeGreaterThanOrEqual(4);
    expect(citiesOf(data.events).length).toBeGreaterThanOrEqual(3);
  });
  it("cites an official https page and a review date on every entry", () => {
    for (const e of data.events) {
      expect(e.source_url).toMatch(/^https:\/\//);
      expect(e.next_review > e.reviewed_at).toBe(true);
    }
  });
  it("keeps at least one entry without dates (never inferred)", () => {
    expect(data.events.some((e) => e.starts === null && e.ends === null)).toBe(true);
  });
});

describe("parseEvents validation", () => {
  it("accepts a minimal row", () => {
    expect(parseEvents(row()).events).toHaveLength(1);
  });
  it.each([
    ["unknown industry", { industries: '"nope"' }],
    ["unknown kind", { kind: '"fiesta"' }],
    ["unknown format", { format: '"mars"' }],
    ["bad date", { starts: '"2027-02-30"' }],
    ["ends before starts", { starts: '"2027-02-10"', ends: '"2027-02-09"' }],
    ["ends without starts", { ends: '"2027-02-09"' }],
    ["http source", { source_url: '"http://example.org/"' }],
    ["review not after", { next_review: '"2026-12-01"' }],
  ])("rejects %s", (_n, over) => {
    expect(() => parseEvents(row(over))).toThrow();
  });
});

describe("status and dates", () => {
  const e = { starts: "2027-02-26", ends: "2027-02-28" };
  it("is upcoming until the last day, then past", () => {
    expect(statusOf(e, "2027-02-27")).toBe("upcoming");
    expect(statusOf(e, "2027-02-28")).toBe("upcoming");
    expect(statusOf(e, "2027-03-01")).toBe("past");
  });
  it("never guesses without dates", () => {
    expect(statusOf({ starts: null, ends: null }, "2027-01-01")).toBe("nodates");
  });
  it("formats ranges in Spanish", () => {
    expect(formatRange("2027-02-26", "2027-02-28")).toBe("26 al 28 de febrero de 2027");
    expect(formatRange("2026-10-14", "2026-10-14")).toBe("14 de octubre de 2026");
    expect(formatRange("2026-02-09", "2026-03-12")).toBe("9 de febrero al 12 de marzo de 2026");
  });
  it("reads Spain's date across the UTC boundary", () => {
    expect(todayInSpain(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });
});

describe("filters", () => {
  it("drops values that are not in the data", () => {
    const f = parseEventFilters(
      { industria: "nope", ciudad: "Atlantis", formato: "x" },
      data.events,
    );
    expect(f).toEqual({ industria: null, ciudad: null, formato: null });
  });
  it("matches an open-to-all event under any industry", () => {
    const f = parseEventFilters({ industria: "consultoria" }, data.events);
    const out = filterEvents(data.events, f);
    expect(out.some((e) => e.industries.length === 0)).toBe(true);
    expect(
      out.every((e) => e.industries.length === 0 || e.industries.includes("consultoria")),
    ).toBe(true);
  });
  it("combines city and format and builds plain links", () => {
    const f = parseEventFilters({ ciudad: "Barcelona", formato: "presencial" }, data.events);
    expect(filterEvents(data.events, f).every((e) => e.city === "Barcelona")).toBe(true);
    expect(filterHref(f)).toBe("/eventos?ciudad=Barcelona&formato=presencial");
    expect(filterHref({ industria: null, ciudad: null, formato: null })).toBe("/eventos");
  });
});

describe("buildEventIcs", () => {
  const stamp = new Date("2026-12-02T10:00:00Z");
  it("returns null for an event without dates", () => {
    const e = data.events.find((x) => x.starts === null)!;
    expect(buildEventIcs(e, stamp)).toBeNull();
  });
  it("makes one all-day event whose end is the day after the last day", () => {
    const e = data.events.find((x) => x.id === "hackudc-2027")!;
    const ics = buildEventIcs(e, stamp)!;
    expect(ics).toContain("DTSTART;VALUE=DATE:20270226");
    expect(ics).toContain("DTEND;VALUE=DATE:20270301");
    expect(ics).toContain(`URL:${e.source_url}`);
    expect(ics.split("\r\n").filter((l) => l === "BEGIN:VEVENT")).toHaveLength(1);
    expect(ics.endsWith("\r\n")).toBe(true);
  });
});
