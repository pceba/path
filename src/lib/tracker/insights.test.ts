import { describe, expect, it } from "vitest";
import {
  computeStats,
  deadlineStatus,
  filterApplications,
  filterByQuery,
  filterBySector,
  nextStepsIcs,
  normalizeSearchText,
  sortApplications,
  toCsv,
} from "./insights";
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
  checklist: [],
  url: null,
  notes: null,
  contact_name: null,
  contact_role: null,
  contact_url_or_email: null,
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

describe("normalizeSearchText and filterByQuery", () => {
  it("normalizes accents, case and whitespace", () => {
    expect(normalizeSearchText("  Entrevista   Técnica  Ávila ")).toBe("entrevista tecnica avila");
    expect(normalizeSearchText("Banca de Inversión")).toBe("banca de inversion");
  });

  it("matches case- and accent-insensitively across firm, role, next_step and notes", () => {
    const list = [
      app({ id: "1", firm: "McKinsey & Company", role: "Business Analyst" }),
      app({ id: "2", firm: "Uría Menéndez", role: "Abogado Júnior", next_step: "Caso práctico" }),
      app({
        id: "3",
        firm: "Bain",
        notes: "Llamar a Sofía tras la revisión de currículum",
      }),
    ];
    expect(filterByQuery(list, "   ").map((a) => a.id)).toEqual(["1", "2", "3"]);
    expect(filterByQuery(list, "uria").map((a) => a.id)).toEqual(["2"]);
    expect(filterByQuery(list, "BUSINESS").map((a) => a.id)).toEqual(["1"]);
    expect(filterByQuery(list, "practico").map((a) => a.id)).toEqual(["2"]);
    expect(filterByQuery(list, "sofia").map((a) => a.id)).toEqual(["3"]);
    expect(filterByQuery(list, "curriculum").map((a) => a.id)).toEqual(["3"]);
    expect(filterByQuery(list, "inexistente")).toEqual([]);
  });

  it("matches case- and accent-insensitively across contact_name and contact_role", () => {
    const list = [
      app({
        id: "1",
        firm: "McKinsey",
        contact_name: "Sofía Martín",
        contact_role: "Alumni referencia",
      }),
      app({
        id: "2",
        firm: "Bain",
        contact_name: "Carlos Ruiz",
        contact_role: "Recruiter Campus",
      }),
    ];
    expect(filterByQuery(list, "sofia martin").map((a) => a.id)).toEqual(["1"]);
    expect(filterByQuery(list, "alumni").map((a) => a.id)).toEqual(["1"]);
    expect(filterByQuery(list, "recruiter").map((a) => a.id)).toEqual(["2"]);
  });

  it("matches checklist step text case- and accent-insensitively", () => {
    const list = [
      app({
        id: "1",
        firm: "BCG",
        checklist: [
          { id: "s1", text: "Revisión de currículum", done: true, due_on: null },
          { id: "s2", text: "Simulación técnica", done: false, due_on: "2026-12-12" },
        ],
      }),
      app({ id: "2", firm: "Bain" }),
    ];
    expect(filterByQuery(list, "simulacion").map((a) => a.id)).toEqual(["1"]);
    expect(filterByQuery(list, "curriculum").map((a) => a.id)).toEqual(["1"]);
  });

  it("combines sector and search filters", () => {
    const list = [
      app({ id: "1", firm: "Alfa", industry: "consulting", notes: "Caso de mercado" }),
      app({ id: "2", firm: "Alfa Law", industry: "big-law", notes: "Caso mercantil" }),
    ];
    expect(
      filterApplications(list, { sector: "consulting", query: "alfa" }).map((a) => a.id),
    ).toEqual(["1"]);
    expect(filterApplications(list, { sector: "big-law", query: "mercado" })).toEqual([]);
  });
});

describe("sortApplications", () => {
  it("orders next_step soonest first (overdue before upcoming) with undated last and firm tie-break", () => {
    const list = [
      app({ id: "undated-b", firm: "Zeta", next_step_on: null }),
      app({ id: "later", firm: "Gamma", next_step_on: "2026-12-20" }),
      app({ id: "overdue", firm: "Delta", next_step_on: "2026-11-28" }),
      app({ id: "tie-b", firm: "Beta", next_step_on: "2026-12-05" }),
      app({ id: "tie-a", firm: "Ávila", next_step_on: "2026-12-05" }),
      app({ id: "undated-a", firm: "Alfa", next_step_on: null }),
    ];
    const sorted = sortApplications(list, "next_step");
    expect(sorted.map((a) => a.id)).toEqual([
      "overdue",
      "tie-a",
      "tie-b",
      "later",
      "undated-a",
      "undated-b",
    ]);
    // Input array is not mutated.
    expect(list[0]?.id).toBe("undated-b");
  });

  it("orders applied newest first with undated last and firm tie-break", () => {
    const list = [
      app({ id: "none", firm: "Alfa", applied_on: null }),
      app({ id: "old", firm: "Beta", applied_on: "2026-10-01" }),
      app({ id: "new-b", firm: "Zeta", applied_on: "2026-11-15" }),
      app({ id: "new-a", firm: "Gamma", applied_on: "2026-11-15" }),
    ];
    expect(sortApplications(list, "applied").map((a) => a.id)).toEqual([
      "new-a",
      "new-b",
      "old",
      "none",
    ]);
  });

  it("orders firm A-Z in Spanish locale with role and created_at tie-breakers", () => {
    const list = [
      app({ id: "c", firm: "Zeta", role: "Analyst", created_at: "2026-01-01T00:00:00Z" }),
      app({ id: "b", firm: "Ávila", role: "Senior", created_at: "2026-01-01T00:00:00Z" }),
      app({ id: "a", firm: "Avila", role: "Associate", created_at: "2026-01-02T00:00:00Z" }),
      app({ id: "d", firm: "Bain", role: null, created_at: "2026-01-01T00:00:00Z" }),
    ];
    expect(sortApplications(list, "firm").map((a) => a.id)).toEqual(["a", "b", "d", "c"]);
  });

  it("preserves created_at ascending order for created sort", () => {
    const list = [
      app({ id: "2", firm: "Beta", created_at: "2026-01-02T00:00:00Z" }),
      app({ id: "1", firm: "Zeta", created_at: "2026-01-01T00:00:00Z" }),
      app({ id: "3", firm: "Alfa", created_at: "2026-01-03T00:00:00Z" }),
    ];
    expect(sortApplications(list, "created").map((a) => a.id)).toEqual(["1", "2", "3"]);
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
      [
        app({
          firm: 'A, "B"',
          notes: "=HYPERLINK(1)",
          industry: "ai",
          contact_name: "+Ana, López",
          contact_role: "@Recruiter",
          contact_url_or_email: "-ana@empresa.es",
        }),
      ],
      () => "Inteligencia artificial",
    );
    const [header, row] = csv.trim().split("\r\n");
    expect(header).toContain("Empresa,Sector");
    expect(header).toContain("Nombre del contacto,Rol o relación,Correo o perfil");
    expect(row).toContain('"A, ""B"""');
    expect(row).toContain("'=HYPERLINK(1)");
    expect(row).toContain('"\'+Ana, López"');
    expect(row).toContain("'@Recruiter");
    expect(row).toContain("'-ana@empresa.es");
    expect(row).toContain("Inteligencia artificial");
    expect(row).toContain("Enviada");
  });

  it("exports checklist steps in the Pasos column", () => {
    const csv = toCsv(
      [
        app({
          firm: "McKinsey",
          checklist: [
            { id: "1", text: "Revisar CV", done: true, due_on: null },
            { id: "2", text: "Test online", done: false, due_on: "2026-12-10" },
          ],
        }),
      ],
      () => "Consultoría",
    );
    const [header, row] = csv.trim().split("\r\n");
    expect(header).toContain("Notas,Pasos");
    expect(row).toContain("[x] Revisar CV | [ ] Test online (2026-12-10)");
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
