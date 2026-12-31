import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildTrackedIndex,
  companyToTrackedRef,
  getCompanyStage,
  getPostingStage,
  getProgrammeStage,
  isCalendarRole,
  postingToTrackedRef,
  programmeToTrackedRef,
  sanitizeTrackedRefs,
  savedItemToTrackedRef,
  type TrackedRef,
} from "./tracked-refs";

const createClient = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));

import { listTrackedRefs } from "./actions";

describe("tracked-refs deduplication and lookup", () => {
  it("matches postings and saved items by URL and returns their current stage", () => {
    const refs: TrackedRef[] = [
      {
        firm: "McKinsey",
        role: "Business Analyst",
        url: "https://jobs.mckinsey.com/123",
        stage: "entrevista",
      },
      {
        firm: "BCG",
        role: "Associate",
        url: "https://careers.bcg.com/456",
        stage: "enviada",
      },
    ];
    const index = buildTrackedIndex(refs);

    expect(getPostingStage(index, "https://jobs.mckinsey.com/123")).toBe("entrevista");
    expect(getPostingStage(index, "  https://careers.bcg.com/456  ")).toBe("enviada");
    expect(getPostingStage(index, "https://careers.bain.com/999")).toBeUndefined();
    expect(getPostingStage(index, null)).toBeUndefined();
  });

  it("matches calendar programmes by firm and (calendario) role without colliding on shared careers URLs", () => {
    const sharedUrl = "https://www.alantra.com/careers/students-graduates/";
    const refs: TrackedRef[] = [
      {
        firm: "Alantra",
        role: "Prácticas (calendario)",
        url: sharedUrl,
        stage: "pruebas",
      },
    ];
    const index = buildTrackedIndex(refs);

    expect(isCalendarRole("Prácticas (calendario)")).toBe(true);
    expect(isCalendarRole("Analyst Intern")).toBe(false);
    expect(isCalendarRole(null)).toBe(false);

    expect(getProgrammeStage(index, { firm: "Alantra", programme: "internship" })).toBe("pruebas");
    // Graduate programme at the same firm sharing the careers URL must NOT collide.
    expect(getProgrammeStage(index, { firm: "Alantra", programme: "graduate" })).toBeUndefined();
    // Different firm with the same programme type must NOT collide.
    expect(getProgrammeStage(index, { firm: "Lazard", programme: "internship" })).toBeUndefined();
  });

  it("matches company profiles by firm with role === null or by matching careers URL", () => {
    const refs: TrackedRef[] = [
      {
        firm: "Garrigues",
        role: null,
        url: null,
        stage: "interes",
      },
      {
        firm: "Uría Menéndez",
        role: "Prácticas (calendario)",
        url: "https://www.uria.com/es/carreras",
        stage: "oferta",
      },
      {
        firm: "Cuatrecasas",
        role: "Abogado Junior",
        url: "https://jobs.cuatrecasas.com/job/789",
        stage: "enviada",
      },
    ];
    const index = buildTrackedIndex(refs);

    // Matched via firm + role === null even with no URL.
    expect(
      getCompanyStage(index, { name: "Garrigues", careers: "https://garrigues.com/empleo" }),
    ).toBe("interes");
    // Matched via careers URL even when tracked through a calendar entry.
    expect(
      getCompanyStage(index, {
        name: "Uría Menéndez",
        careers: "https://www.uria.com/es/carreras",
      }),
    ).toBe("oferta");
    // Specific posting at Cuatrecasas does not mark the company profile unless careers URL matches.
    expect(
      getCompanyStage(index, {
        name: "Cuatrecasas",
        careers: "https://www.cuatrecasas.com/empleo",
      }),
    ).toBeUndefined();
  });

  it("keeps the first (newest) stage when duplicate entries exist for the same key", () => {
    const refs: TrackedRef[] = [
      {
        firm: "Bain",
        role: "Associate Consultant",
        url: "https://bain.test/1",
        stage: "entrevista",
      },
      {
        firm: "Bain",
        role: "Associate Consultant",
        url: "https://bain.test/1",
        stage: "interes",
      },
    ];
    const index = buildTrackedIndex(refs);
    expect(getPostingStage(index, "https://bain.test/1")).toBe("entrevista");
  });

  it("sanitizes raw rows and drops invalid stages or missing firms", () => {
    const cleaned = sanitizeTrackedRefs([
      { firm: "  Acme  ", role: "  Analyst  ", url: " https://acme.test/1 ", stage: "interes" },
      { firm: "NoRole", role: "", url: null, stage: "oferta" },
      { firm: "", role: "Bad", url: "https://x.test", stage: "interes" },
      { firm: "BadStage", role: null, url: null, stage: "unknown" },
      null,
    ]);
    expect(cleaned).toEqual([
      { firm: "Acme", role: "Analyst", url: "https://acme.test/1", stage: "interes" },
      { firm: "NoRole", role: null, url: null, stage: "oferta" },
    ]);
  });

  it("builds optimistic refs matching each lookup helper", () => {
    const postingRef = postingToTrackedRef({
      company: "Acme",
      title: "Junior Analyst",
      source_url: "https://acme.test/jobs/1",
    });
    const savedRef = savedItemToTrackedRef({
      ref: "https://acme.test/jobs/2",
      data: { title: "Graduate", company: "Beta" },
    });
    const progRef = programmeToTrackedRef({
      firm: "Alantra",
      programme: "graduate",
      source_url: "https://alantra.test/careers",
    });
    const firmRef = companyToTrackedRef({
      name: "McKinsey",
      careers: "https://mckinsey.test/careers",
    });

    const index = buildTrackedIndex([postingRef, savedRef, progRef, firmRef]);
    expect(getPostingStage(index, "https://acme.test/jobs/1")).toBe("interes");
    expect(getPostingStage(index, "https://acme.test/jobs/2")).toBe("interes");
    expect(getProgrammeStage(index, { firm: "Alantra", programme: "graduate" })).toBe("interes");
    expect(
      getCompanyStage(index, { name: "McKinsey", careers: "https://mckinsey.test/careers" }),
    ).toBe("interes");
  });
});

describe("listTrackedRefs action", () => {
  beforeEach(() => createClient.mockReset());

  it("returns signedOut when no session is active", async () => {
    createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: null } }) },
    });
    expect(await listTrackedRefs()).toEqual({ items: [], signedOut: true });
  });

  it("fetches compact tracked refs ordered by updated_at descending when signed in", async () => {
    const order = vi.fn().mockResolvedValue({
      data: [{ url: "https://example.test/1", firm: "Acme", role: "Analyst", stage: "entrevista" }],
      error: null,
    });
    const select = vi.fn().mockReturnValue({ order });
    const from = vi.fn().mockReturnValue({ select });
    createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) },
      from,
    });

    const result = await listTrackedRefs();
    expect(from).toHaveBeenCalledWith("applications");
    expect(select).toHaveBeenCalledWith("url, firm, role, stage");
    expect(order).toHaveBeenCalledWith("updated_at", { ascending: false });
    expect(result).toEqual({
      items: [
        { url: "https://example.test/1", firm: "Acme", role: "Analyst", stage: "entrevista" },
      ],
    });
  });
});
