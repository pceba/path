import { describe, expect, it } from "vitest";
import { computeStats, deadlineStatus, filterBySector, nextStepsIcs, toCsv } from "./insights";
import type { Application } from "./types";

const app = (over: Partial<Application>): Application => ({
  id: "id1",
  firm: "Firma",
  industry: null,
  role: null,
  stage: "enviada",
  applied_on: null,
  next_step: null,
  next_step_on: null,
  url: null,
  notes: null,
  created_at: "",
  updated_at: "",
  ...over,
});

describe("computeStats", () => {
  it("counts total, in progress and the response rate over sent entries", () => {
    const s = computeStats([
      app({ stage: "interes" }),
      app({ stage: "enviada" }),
      app({ stage: "pruebas" }),
      app({ stage: "entrevista" }),
      app({ stage: "descartada" }),
    ]);
    expect(s).toEqual({ total: 5, inProgress: 3, sent: 4, responseRate: 50 });
  });
  it("has no rate before anything is sent", () => {
    expect(computeStats([app({ stage: "interes" })]).responseRate).toBeNull();
    expect(computeStats([]).total).toBe(0);
  });
});

describe("filterBySector", () => {
  const list = [app({ id: "a", industry: "big-law" }), app({ id: "b" })];
  it("filters by sector, by none, and passes all", () => {
    expect(filterBySector(list, "all")).toHaveLength(2);
    expect(filterBySector(list, "big-law").map((a) => a.id)).toEqual(["a"]);
    expect(filterBySector(list, "none").map((a) => a.id)).toEqual(["b"]);
  });
});

describe("deadlineStatus", () => {
  const today = "2026-12-01";
  it("flags overdue and this-week steps of open entries only", () => {
    expect(deadlineStatus(app({ next_step_on: "2026-11-30" }), today)).toBe("overdue");
    expect(deadlineStatus(app({ next_step_on: "2026-12-01" }), today)).toBe("week");
    expect(deadlineStatus(app({ next_step_on: "2026-12-08" }), today)).toBe("week");
    expect(deadlineStatus(app({ next_step_on: "2026-12-09" }), today)).toBeNull();
    expect(
      deadlineStatus(app({ next_step_on: "2026-11-30", stage: "descartada" }), today),
    ).toBeNull();
    expect(deadlineStatus(app({}), today)).toBeNull();
  });
});

describe("toCsv", () => {
  it("quotes cells, escapes quotes and defuses spreadsheet formulas", () => {
    const csv = toCsv(
      [app({ firm: 'A, "B"', notes: "=HYPERLINK(1)", industry: "ai" })],
      () => "Inteligencia artificial",
    );
    const [header, row] = csv.trim().split("\r\n");
    expect(header).toContain("Empresa,Sector");
    expect(row).toContain('"A, ""B"""');
    expect(row).toContain("'=HYPERLINK(1)");
    expect(row).toContain("Inteligencia artificial");
    expect(row).toContain("Enviada");
  });
});

describe("nextStepsIcs", () => {
  it("builds all-day events with URL, DESCRIPTION and a one-day VALARM for dated, non-discarded steps", () => {
    const ics = nextStepsIcs(
      [
        app({
          id: "x",
          firm: "Acme",
          role: "Analyst Intern",
          stage: "entrevista",
          next_step: "Entrevista; RR. HH.",
          next_step_on: "2026-12-10",
          url: "https://acme.test/jobs/1",
          notes: "Repasar caso, llevar CV",
        }),
        app({ id: "y", next_step_on: "2026-12-11", stage: "descartada" }),
        app({ id: "z" }),
      ],
      new Date("2026-12-01T10:00:00Z"),
    )!;
    const lines = ics.split("\r\n");
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(lines).toContain("DTSTART;VALUE=DATE:20261210");
    expect(lines).toContain("DTEND;VALUE=DATE:20261211");
    expect(lines).toContain("SUMMARY:Acme: Entrevista\\; RR. HH.");
    expect(lines).toContain(
      "DESCRIPTION:Puesto: Analyst Intern\\nFase: Entrevista\\nNotas: Repasar caso\\, llevar CV",
    );
    expect(lines).toContain("URL:https://acme.test/jobs/1");
    expect(lines).toContain("BEGIN:VALARM");
    expect(lines).toContain("ACTION:DISPLAY");
    expect(lines).toContain("TRIGGER:-P1D");
    expect(lines).toContain("DESCRIPTION:Recordatorio: Acme: Entrevista\\; RR. HH.");
    expect(lines).toContain("END:VALARM");
    expect(ics).toContain("\r\n");
  });
  it("returns null with nothing dated", () => {
    expect(nextStepsIcs([app({})])).toBeNull();
  });
  it("strips bare CR and escapes CRLF to prevent line injection", () => {
    const ics = nextStepsIcs(
      [
        app({
          id: "x",
          firm: "Acme\rCorp",
          next_step: "Caso\r\nBEGIN:VALARM\rTRIGGER:PT0S",
          next_step_on: "2026-12-31",
          url: "https://acme.test/a\r\nTRIGGER:PT0S",
        }),
      ],
      new Date("2026-12-01T10:00:00Z"),
    )!;
    const lines = ics.split("\r\n");
    expect(lines.every((line) => !line.includes("\r") && !line.includes("\n"))).toBe(true);
    expect(lines).toContain("SUMMARY:AcmeCorp: Caso\\nBEGIN:VALARMTRIGGER:PT0S");
    expect(lines).toContain("URL:https://acme.test/aTRIGGER:PT0S");
    expect(lines).not.toContain("TRIGGER:PT0S");
    expect(lines).toContain("TRIGGER:-P1D");
    expect(lines.filter((line) => line === "BEGIN:VALARM")).toHaveLength(1);
    expect(lines).toContain("DTEND;VALUE=DATE:20270101");
  });
});
