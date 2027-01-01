import { describe, expect, it } from "vitest";
import { sanitizeTrackedApplications } from "./tracked-applications";

describe("sanitizeTrackedApplications", () => {
  it("keeps valid compact rows, deduplicates by id, and coerces invalid optional fields", () => {
    const result = sanitizeTrackedApplications([
      {
        id: "app-1",
        firm: " McKinsey ",
        role: " Business Analyst ",
        industry: "consulting",
        stage: "entrevista",
        notes: "should never be preserved",
      },
      {
        id: "app-1",
        firm: "Duplicate",
        role: null,
        industry: "ai",
        stage: "interes",
      },
      {
        id: "app-2",
        firm: "Uría Menéndez",
        role: "   ",
        industry: "not-a-valid-industry",
        stage: "enviada",
      },
      { id: "", firm: "Missing ID", stage: "interes" },
      { id: "app-3", firm: "   ", stage: "interes" },
      { id: "app-4", firm: "Bad Stage", stage: "unknown" },
      null,
    ]);

    expect(result).toEqual([
      {
        id: "app-1",
        firm: "McKinsey",
        role: "Business Analyst",
        industry: "consulting",
        stage: "entrevista",
      },
      {
        id: "app-2",
        firm: "Uría Menéndez",
        role: null,
        industry: null,
        stage: "enviada",
      },
    ]);
  });

  it("returns empty list for non-array inputs", () => {
    expect(sanitizeTrackedApplications(null)).toEqual([]);
    expect(sanitizeTrackedApplications({})).toEqual([]);
  });
});
