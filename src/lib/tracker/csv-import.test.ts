import { describe, expect, it } from "vitest";
import { INDUSTRY_LABELS } from "@/lib/postings/types";
import {
  autoMapHeaders,
  buildImportPreview,
  detectDelimiter,
  formatImportSummary,
  normalizeDate,
  normalizeIndustry,
  normalizeStage,
  normalizeUrl,
  parseCsv,
  sanitizeCell,
} from "./csv-import";
import { toCsv } from "./insights";
import { MAX_IMPORT, type Application } from "./types";

const app = (over: Partial<Application>): Application => ({
  id: "id1",
  firm: "McKinsey & Company",
  industry: "consulting",
  role: "Business Analyst",
  stage: "enviada",
  applied_on: "2026-03-10",
  next_step: "Caso práctico",
  next_step_on: "2026-03-20",
  checklist: [],
  url: "https://mckinsey.test/jobs/ba",
  notes: "Preparar sizing",
  contact_name: null,
  contact_role: null,
  contact_url_or_email: null,
  created_at: "2026-03-10T10:00:00Z",
  updated_at: "2026-03-10T10:00:00Z",
  ...over,
});

describe("detectDelimiter and parseCsv (RFC 4180)", () => {
  it("strips UTF-8 BOM and detects comma vs semicolon delimiters", () => {
    expect(detectDelimiter("\uFEFFEmpresa,Puesto,Fase\nMcKinsey,Analyst,Enviada")).toBe(",");
    expect(detectDelimiter("\uFEFFEmpresa;Puesto;Fase\nMcKinsey;Analyst;Enviada")).toBe(";");
    // Quoted semicolons inside a comma-delimited header do not fool detection.
    expect(detectDelimiter('"Empresa;Nombre",Puesto,Fase\nA,B,C')).toBe(",");
  });

  it("parses quoted fields, escaped quotes, embedded newlines, and skips blank trailing lines", () => {
    const csv = [
      "\uFEFFEmpresa,Puesto,Notas",
      '"McKinsey, ""M&C""",Business Analyst,"Línea 1',
      'Línea 2 con ""comillas"""',
      'Bain,"Associate, Madrid",Normal',
      "   ",
      "",
    ].join("\r\n");

    const parsed = parseCsv(csv);
    expect(parsed.delimiter).toBe(",");
    expect(parsed.headers).toEqual(["Empresa", "Puesto", "Notas"]);
    expect(parsed.rows).toEqual([
      ['McKinsey, "M&C"', "Business Analyst", 'Línea 1\r\nLínea 2 con "comillas"'],
      ["Bain", "Associate, Madrid", "Normal"],
    ]);
  });

  it("parses Spanish Excel semicolon-delimited CSVs", () => {
    const csv = "Empresa;Sector;Puesto;Fase\nUría Menéndez;Big Law;Abogado Júnior;Entrevista\n";
    const parsed = parseCsv(csv);
    expect(parsed.delimiter).toBe(";");
    expect(parsed.headers).toEqual(["Empresa", "Sector", "Puesto", "Fase"]);
    expect(parsed.rows).toEqual([["Uría Menéndez", "Big Law", "Abogado Júnior", "Entrevista"]]);
  });

  it("returns empty headers and rows for blank input", () => {
    expect(parseCsv("   \r\n\n")).toEqual({ delimiter: ",", headers: [], rows: [] });
  });
});

describe("sanitizeCell and toCsv round-trip", () => {
  it("strips single leading formula-guard apostrophe and unsafe control chars", () => {
    expect(sanitizeCell("'=HYPERLINK(1)")).toBe("=HYPERLINK(1)");
    expect(sanitizeCell("'+SUM(A1:A2)")).toBe("+SUM(A1:A2)");
    expect(sanitizeCell("'-100")).toBe("-100");
    expect(sanitizeCell("'@cmd")).toBe("@cmd");
    expect(sanitizeCell("'\tindented")).toBe("indented");
    // Regular apostrophe not followed by a formula trigger is preserved.
    expect(sanitizeCell("'90s Club")).toBe("'90s Club");
    // Control chars are removed while notes can preserve newlines.
    expect(sanitizeCell("Line 1\u0000\r\nLine 2", true)).toBe("Line 1\nLine 2");
    expect(sanitizeCell("Firm\u0007Name", false)).toBe("Firm Name");
  });

  it("round-trips all nine Path CSV_HEADER fields from toCsv without stray apostrophes", () => {
    const original = [
      app({
        firm: 'A, "B"',
        industry: "ai",
        role: "ML Engineer",
        stage: "entrevista",
        applied_on: "2026-04-01",
        next_step: "Entrevista técnica",
        next_step_on: "2026-04-12",
        url: "https://acme.test/ml",
        notes: "=SUMA(1)\nSegunda línea",
      }),
    ];
    const exported = `\uFEFF${toCsv(original, (i) => INDUSTRY_LABELS[i])}`;
    const parsed = parseCsv(exported);
    const mapping = autoMapHeaders(parsed.headers);
    const preview = buildImportPreview(parsed, mapping, [], { skipDuplicates: true });

    expect(preview.readyCount).toBe(1);
    expect(preview.invalidCount).toBe(0);
    expect(preview.toImport[0]).toEqual({
      firm: 'A, "B"',
      industry: "ai",
      role: "ML Engineer",
      stage: "entrevista",
      applied_on: "2026-04-01",
      next_step: "Entrevista técnica",
      next_step_on: "2026-04-12",
      checklist: [],
      url: "https://acme.test/ml",
      notes: "=SUMA(1)\nSegunda línea",
      contact_name: null,
      contact_role: null,
      contact_url_or_email: null,
    });

    // Re-exporting re-applies formula neutralization.
    const reExported = toCsv(
      [{ ...preview.toImport[0]!, id: "x", created_at: "", updated_at: "" }],
      (i) => INDUSTRY_LABELS[i],
    );
    expect(reExported).toContain("'=SUMA(1)");
  });
});

describe("autoMapHeaders", () => {
  it("maps Path CSV_HEADER columns automatically", () => {
    const mapping = autoMapHeaders([
      "Empresa",
      "Sector",
      "Puesto",
      "Fase",
      "Fecha de envío",
      "Próximo paso",
      "Fecha del paso",
      "Enlace",
      "Notas",
    ]);
    expect(mapping).toEqual([
      "firm",
      "industry",
      "role",
      "stage",
      "applied_on",
      "next_step",
      "next_step_on",
      "url",
      "notes",
    ]);
  });

  it("maps Simplify, Teal, Huntr and Google Sheets English headers", () => {
    const mapping = autoMapHeaders([
      "Company Name",
      "Job Title",
      "Status",
      "Date Applied",
      "Job URL",
      "Industry",
      "Next Step",
      "Follow Up Date",
      "Comments",
      "Extra Custom Column",
    ]);
    expect(mapping).toEqual([
      "firm",
      "role",
      "stage",
      "applied_on",
      "url",
      "industry",
      "next_step",
      "next_step_on",
      "notes",
      "",
    ]);
  });

  it("never assigns the same target field to two columns", () => {
    const mapping = autoMapHeaders(["Company", "Employer", "Link", "URL"]);
    expect(mapping).toEqual(["firm", "", "url", ""]);
  });
});

describe("value normalization", () => {
  it("normalizes Spanish and English stage synonyms", () => {
    expect(normalizeStage("")).toBe("interes");
    expect(normalizeStage("Saved")).toBe("interes");
    expect(normalizeStage("Wishlist")).toBe("interes");
    expect(normalizeStage("Applied")).toBe("enviada");
    expect(normalizeStage("Online Assessment")).toBe("pruebas");
    expect(normalizeStage("Phone Screen")).toBe("entrevista");
    expect(normalizeStage("Interviewing")).toBe("entrevista");
    expect(normalizeStage("Offer Received")).toBe("oferta");
    expect(normalizeStage("Rejected")).toBe("descartada");
    expect(normalizeStage("Withdrawn")).toBe("descartada");
    expect(normalizeStage("Me interesa")).toBe("interes");
    expect(normalizeStage("Unknown Stage")).toBe("Unknown Stage");
  });

  it("normalizes industry labels, slugs, and English synonyms", () => {
    expect(normalizeIndustry("Consultoría")).toBe("consulting");
    expect(normalizeIndustry("Banca de inversión")).toBe("investment-banking");
    expect(normalizeIndustry("Investment Banking")).toBe("investment-banking");
    expect(normalizeIndustry("Big Law")).toBe("big-law");
    expect(normalizeIndustry("AI")).toBe("ai");
    expect(normalizeIndustry("Data Science")).toBe("data-science");
    expect(normalizeIndustry("Private Equity")).toBe("private-equity");
    expect(normalizeIndustry("Startup")).toBe("entrepreneurship");
    // Unrecognized external industry becomes null rather than failing the row.
    expect(normalizeIndustry("Retail & Hospitality")).toBeNull();
  });

  it("normalizes ISO, European DD/MM/YYYY, and unambiguous US MM/DD/YYYY dates", () => {
    expect(normalizeDate("")).toBe("");
    expect(normalizeDate("2026-04-15")).toBe("2026-04-15");
    expect(normalizeDate("2026-04-15T14:30:00Z")).toBe("2026-04-15");
    expect(normalizeDate("15/04/2026")).toBe("2026-04-15");
    expect(normalizeDate("5/3/2026")).toBe("2026-03-05");
    expect(normalizeDate("15-04-2026")).toBe("2026-04-15");
    expect(normalizeDate("15.04.2026")).toBe("2026-04-15");
    expect(normalizeDate("04/25/2026")).toBe("2026-04-25");
    // Invalid dates stay raw so validateDraft reports an error.
    expect(normalizeDate("31/02/2026")).toBe("31/02/2026");
    expect(normalizeDate("not-a-date")).toBe("not-a-date");
  });

  it("normalizes HTTPS scheme casing and leaves invalid URLs for validateDraft", () => {
    expect(normalizeUrl("HTTPS://Acme.test/jobs/1")).toBe("https://Acme.test/jobs/1");
    expect(normalizeUrl("http://acme.test")).toBe("http://acme.test");
  });
});

describe("buildImportPreview (deduplication, validation, cap)", () => {
  it("flags duplicates by exact URL or normalized firm+role and respects skipDuplicates", () => {
    const existing = [
      app({
        firm: "Uría Menéndez",
        role: "Abogado Júnior",
        url: "https://uria.test/jobs/1",
      }),
    ];
    const parsed = parseCsv(
      [
        "Company,Position,Status,URL,Date Applied",
        // Duplicate by exact URL (different firm/role text)
        "Uria,Junior Lawyer,Applied,https://uria.test/jobs/1,10/03/2026",
        // Duplicate by accent/case-insensitive firm + role
        "uria   menendez,ABOGADO JUNIOR,Interviewing,,11/03/2026",
        // Valid new row
        "Bain & Company,Associate Consultant,Applied,https://bain.test/1,12/03/2026",
        // Duplicate within the same CSV file
        "Bain & Company,Associate Consultant,Applied,,12/03/2026",
        // Invalid row (missing company + http URL)
        ",Analyst,Applied,http://bad.test,31/02/2026",
      ].join("\n"),
    );
    const mapping = autoMapHeaders(parsed.headers);

    const skipped = buildImportPreview(parsed, mapping, existing, { skipDuplicates: true });
    expect(skipped.readyCount).toBe(1);
    expect(skipped.duplicateCount).toBe(3);
    expect(skipped.invalidCount).toBe(1);
    expect(skipped.toImport[0]?.firm).toBe("Bain & Company");
    expect(skipped.rows[0]?.duplicateReason).toBe("url");
    expect(skipped.rows[1]?.duplicateReason).toBe("firm_role");
    expect(skipped.rows[4]?.status).toBe("invalid");
    expect(skipped.rows[4]?.errors.firm).toBeDefined();
    expect(skipped.rows[4]?.errors.url).toBeDefined();
    expect(skipped.rows[4]?.errors.applied_on).toBeDefined();

    const includeDups = buildImportPreview(parsed, mapping, existing, { skipDuplicates: false });
    expect(includeDups.readyCount).toBe(4);
    expect(includeDups.duplicateCount).toBe(3);
    expect(includeDups.invalidCount).toBe(1);
  });

  it("caps batch imports at MAX_IMPORT (200) and tracks overflow rows", () => {
    const lines = ["Empresa,Puesto"];
    for (let i = 1; i <= MAX_IMPORT + 5; i++) {
      lines.push(`Firma ${i},Analista ${i}`);
    }
    const parsed = parseCsv(lines.join("\n"));
    const mapping = autoMapHeaders(parsed.headers);
    const preview = buildImportPreview(parsed, mapping, [], { skipDuplicates: true });

    expect(preview.totalRows).toBe(MAX_IMPORT + 5);
    expect(preview.readyCount).toBe(MAX_IMPORT);
    expect(preview.overflowCount).toBe(5);
    expect(preview.toImport).toHaveLength(MAX_IMPORT);
  });
});

describe("formatImportSummary", () => {
  it("formats singular and plural Spanish tú summaries", () => {
    expect(formatImportSummary({ imported: 1, skippedDuplicates: 0, invalid: 0 })).toBe(
      "Has importado 1 candidatura.",
    );
    expect(formatImportSummary({ imported: 5, skippedDuplicates: 1, invalid: 2 })).toBe(
      "Has importado 5 candidaturas (1 duplicada omitida, 2 filas con errores).",
    );
  });
});
