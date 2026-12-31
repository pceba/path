import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  citiesOf,
  eventsIcsCalendarName,
  eventsIcsFilename,
  eventsIcsHref,
  eventsIcsLabel,
  filterEvents,
  filterHref,
  formatRange,
  parseEventFilters,
  parseEvents,
  statusOf,
  todayInSpain,
} from "./events";
import { buildEventIcs, buildEventsIcs } from "./ics";
import { GET as getIndustryIcs } from "../../app/(public)/eventos/ics/industria/[slug]/route";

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

describe("buildEventsIcs", () => {
  const stamp = new Date("2026-12-02T10:00:00Z");

  it("wraps multiple dated events in a valid RFC 5545 calendar and omits undated ones", () => {
    const dated = data.events.filter((e) => e.starts !== null);
    const undated = data.events.filter((e) => e.starts === null);
    expect(dated.length).toBeGreaterThanOrEqual(2);
    expect(undated.length).toBeGreaterThanOrEqual(1);

    const ics = buildEventsIcs(data.events, "Path: Eventos", stamp);
    const lines = ics.split("\r\n");

    expect(lines[0]).toBe("BEGIN:VCALENDAR");
    expect(lines).toContain("VERSION:2.0");
    expect(lines).toContain("PRODID:-//Path//Eventos//ES");
    expect(lines).toContain("CALSCALE:GREGORIAN");
    expect(lines).toContain("X-WR-CALNAME:Path: Eventos");
    expect(lines[lines.length - 2]).toBe("END:VCALENDAR");
    expect(ics.endsWith("\r\n")).toBe(true);
    expect(lines.filter((l) => l === "BEGIN:VEVENT")).toHaveLength(dated.length);
    expect(lines.filter((l) => l === "END:VEVENT")).toHaveLength(dated.length);
  });

  it("handles an empty event list cleanly", () => {
    const ics = buildEventsIcs([], "Path: Consultoría", stamp);
    const lines = ics.split("\r\n");
    expect(lines).toContain("BEGIN:VCALENDAR");
    expect(lines).toContain("X-WR-CALNAME:Path: Consultoría");
    expect(lines).toContain("END:VCALENDAR");
    expect(lines.filter((l) => l === "BEGIN:VEVENT")).toHaveLength(0);
    expect(ics.endsWith("\r\n")).toBe(true);
  });

  it("escapes commas, semicolons, and newlines in calendar name and event fields", () => {
    const sample = {
      ...data.events.find((e) => e.starts !== null)!,
      name: "Foro A, B; C\nEdición",
      organiser: "Org, S.L.; Dept\nCampus",
      city: "Madrid, Centro",
    };
    const ics = buildEventsIcs([sample], "Eventos, Path; 2027\nTest", stamp);
    expect(ics).toContain("X-WR-CALNAME:Eventos\\, Path\\; 2027\\nTest");
    expect(ics).toContain("SUMMARY:Foro A\\, B\\; C\\nEdición");
    expect(ics).toContain("LOCATION:Madrid\\, Centro");
    expect(ics).toContain("DESCRIPTION:Organiza: Org\\, S.L.\\; Dept\\nCampus.");
  });

  it("strips bare CR in escaped text fields and strips CR/LF in URL", () => {
    const sample = {
      ...data.events.find((e) => e.starts !== null)!,
      name: "Foro\rInjected",
      edition: "2027",
      organiser: "Org\rDept",
      source_url: "https://example.org/evento\r\nBEGIN:VALARM\nTRIGGER:PT0S",
    };
    const ics = buildEventsIcs([sample], "Path\rEventos", stamp);
    const lines = ics.split("\r\n");

    expect(lines.every((line) => !line.includes("\r") && !line.includes("\n"))).toBe(true);
    expect(lines).toContain("X-WR-CALNAME:PathEventos");
    expect(lines).toContain("SUMMARY:ForoInjected (2027)");
    expect(lines).toContain("URL:https://example.org/eventoBEGIN:VALARMTRIGGER:PT0S");
    expect(lines).not.toContain("BEGIN:VALARM");
    expect(lines).not.toContain("TRIGGER:PT0S");
  });
});

describe("filtered events .ics export", () => {
  it("builds hrefs, filenames, labels, and calendar names for unfiltered and filtered states", () => {
    expect(eventsIcsHref({ industria: null, ciudad: null, formato: null })).toBe(
      "/eventos/ics/industria/todas",
    );
    expect(eventsIcsHref({ industria: "consultoria", ciudad: null, formato: null })).toBe(
      "/eventos/ics/industria/consultoria",
    );
    expect(
      eventsIcsHref({ industria: "consultoria", ciudad: "Madrid", formato: "presencial" }),
    ).toBe("/eventos/ics/industria/consultoria?ciudad=Madrid&formato=presencial");

    expect(eventsIcsFilename({ industria: "consultoria", ciudad: null, formato: null })).toBe(
      "path-eventos-consultoria.ics",
    );
    expect(
      eventsIcsFilename({ industria: "consultoria", ciudad: "A Coruña", formato: "presencial" }),
    ).toBe("path-eventos-consultoria-a-coruna-presencial.ics");

    expect(eventsIcsLabel({ industria: null, ciudad: null, formato: null }, null)).toBe(
      "Descargar calendario (.ics) de todos los próximos",
    );
    expect(
      eventsIcsLabel(
        { industria: "consultoria", ciudad: "Madrid", formato: "presencial" },
        "Consultoría",
      ),
    ).toBe("Descargar calendario (.ics) de Consultoría (Madrid, presencial)");

    expect(
      eventsIcsCalendarName(
        { industria: "consultoria", ciudad: "Madrid", formato: "presencial" },
        "Consultoría",
      ),
    ).toBe("Path: Eventos de Consultoría (Madrid, presencial)");
  });

  it("filters GET /eventos/ics/industria/[slug] by ciudad and formato query params", async () => {
    const req = new Request(
      "https://path.example/eventos/ics/industria/todas?ciudad=A%20Coru%C3%B1a&formato=presencial",
    );
    const res = await getIndustryIcs(req, { params: Promise.resolve({ slug: "todas" }) });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toContain(
      'filename="path-eventos-todas-a-coruna-presencial.ics"',
    );
    const ics = await res.text();
    expect(ics).toContain("X-WR-CALNAME:Path: Todos los eventos (A Coruña\\, presencial)");
    expect(ics).toContain("SUMMARY:HackUDC");
    expect(ics).not.toContain("South Summit");

    const consultingMadridReq = new Request(
      "https://path.example/eventos/ics/industria/consultoria?ciudad=Madrid&formato=presencial",
    );
    const consultingMadridRes = await getIndustryIcs(consultingMadridReq, {
      params: Promise.resolve({ slug: "consultoria" }),
    });
    expect(consultingMadridRes.status).toBe(200);
    const consultingMadridIcs = await consultingMadridRes.text();
    expect(consultingMadridIcs).toContain(
      "X-WR-CALNAME:Path: Eventos de Consultoría (Madrid\\, presencial)",
    );
    expect(consultingMadridIcs).not.toContain("HackUDC");
    expect(consultingMadridIcs).not.toContain("South Summit");
  });
});
