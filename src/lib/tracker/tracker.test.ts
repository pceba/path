import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  activeChecklistItem,
  checklistProgress,
  deriveNextStepFromChecklist,
  groupByStage,
  toggleChecklistItem,
  upcomingSteps,
} from "./derive";
import { parseStored, sanitizeStored } from "./store";
import type { Application } from "./types";
import { getContactHref, validateDraft } from "./validate";

const createClient = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));

import { importApplications, moveApplication, toggleChecklistStep } from "./actions";

const base = { firm: "McKinsey", stage: "enviada" };

describe("validateDraft", () => {
  it("accepts a minimal entry and nulls empty optionals", () => {
    const r = validateDraft({ ...base, role: "  ", url: "" });
    expect(r).toMatchObject({ ok: true, value: { firm: "McKinsey", role: null, url: null } });
  });
  it("requires a firm and enforces lengths", () => {
    expect(validateDraft({ firm: "  " })).toMatchObject({ ok: false });
    const r = validateDraft({
      firm: "x".repeat(121),
      notes: "n".repeat(2001),
      next_step: "s".repeat(81),
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["firm", "next_step", "notes"]);
  });
  it("accepts only https URLs", () => {
    expect(validateDraft({ ...base, url: "http://a.es" }).ok).toBe(false);
    expect(validateDraft({ ...base, url: "javascript:alert(1)" }).ok).toBe(false);
    expect(validateDraft({ ...base, url: "https://a.es/x" }).ok).toBe(true);
  });
  it("rejects unknown stages, industries and impossible dates", () => {
    expect(validateDraft({ ...base, stage: "fichada" }).ok).toBe(false);
    expect(validateDraft({ ...base, industry: "retail" }).ok).toBe(false);
    expect(validateDraft({ ...base, industry: "big-law" }).ok).toBe(true);
    expect(validateDraft({ ...base, applied_on: "2026-02-31" }).ok).toBe(false);
  });
  it("tolerates non-object input", () => {
    expect(validateDraft(null).ok).toBe(false);
  });
  it("validates primary contact fields, converts blanks to null, and enforces length and format", () => {
    const blank = validateDraft({
      ...base,
      contact_name: "   ",
      contact_role: "",
      contact_url_or_email: "  ",
    });
    expect(blank).toMatchObject({
      ok: true,
      value: { contact_name: null, contact_role: null, contact_url_or_email: null },
    });

    const withEmail = validateDraft({
      ...base,
      contact_name: " Ana López ",
      contact_role: " Recruiter ",
      contact_url_or_email: " ana@mckinsey.com ",
    });
    expect(withEmail).toMatchObject({
      ok: true,
      value: {
        contact_name: "Ana López",
        contact_role: "Recruiter",
        contact_url_or_email: "ana@mckinsey.com",
      },
    });

    const withHttps = validateDraft({
      ...base,
      contact_url_or_email: "https://www.linkedin.com/in/ana-lopez",
    });
    expect(withHttps).toMatchObject({
      ok: true,
      value: { contact_url_or_email: "https://www.linkedin.com/in/ana-lopez" },
    });

    const tooLong = validateDraft({
      ...base,
      contact_name: "a".repeat(121),
      contact_role: "r".repeat(81),
      contact_url_or_email: `https://example.test/${"x".repeat(240)}`,
    });
    expect(tooLong.ok).toBe(false);
    if (!tooLong.ok) {
      expect(Object.keys(tooLong.errors).sort()).toEqual([
        "contact_name",
        "contact_role",
        "contact_url_or_email",
      ]);
    }

    expect(validateDraft({ ...base, contact_url_or_email: "http://linkedin.com/in/a" }).ok).toBe(
      false,
    );
    expect(validateDraft({ ...base, contact_url_or_email: "javascript:alert(1)" }).ok).toBe(false);
    expect(validateDraft({ ...base, contact_url_or_email: "not-an-email" }).ok).toBe(false);
    expect(validateDraft({ ...base, contact_url_or_email: "ana@domain" }).ok).toBe(false);
    expect(validateDraft({ ...base, contact_url_or_email: "https://example.com/a b" }).ok).toBe(
      false,
    );
  });

  it("validates checklist bounds and syncs next_step/next_step_on from open items", () => {
    const synced = validateDraft({
      ...base,
      next_step: "Legacy step",
      checklist: [
        { id: "s1", text: "Revisar CV", done: true, due_on: "2026-12-01" },
        { id: "s2", text: "Preparar caso", done: false, due_on: null },
        { id: "s3", text: "Test online", done: false, due_on: "2026-12-05" },
      ],
    });
    expect(synced.ok).toBe(true);
    if (synced.ok) {
      expect(synced.value.next_step).toBe("Test online");
      expect(synced.value.next_step_on).toBe("2026-12-05");
      expect(synced.value.checklist).toHaveLength(3);
    }

    const allDone = validateDraft({
      ...base,
      next_step: "Old",
      next_step_on: "2026-12-01",
      checklist: [{ id: "s1", text: "Enviado", done: true, due_on: "2026-12-01" }],
    });
    expect(allDone.ok).toBe(true);
    if (allDone.ok) {
      expect(allDone.value.next_step).toBeNull();
      expect(allDone.value.next_step_on).toBeNull();
    }

    const tooMany = validateDraft({
      ...base,
      checklist: Array.from({ length: 16 }, (_, i) => ({
        id: `s${i}`,
        text: `Paso ${i}`,
        done: false,
        due_on: null,
      })),
    });
    expect(tooMany.ok).toBe(false);
    if (!tooMany.ok) expect(tooMany.errors.checklist).toMatch(/15/);

    const emptyText = validateDraft({
      ...base,
      checklist: [{ id: "s1", text: "   ", done: false, due_on: null }],
    });
    expect(emptyText.ok).toBe(false);
    if (!emptyText.ok) expect(emptyText.errors.checklist).toBeTruthy();

    const tooLong = validateDraft({
      ...base,
      checklist: [{ id: "s1", text: "a".repeat(81), done: false, due_on: null }],
    });
    expect(tooLong.ok).toBe(false);
    if (!tooLong.ok) expect(tooLong.errors.checklist).toMatch(/80/);

    const badDate = validateDraft({
      ...base,
      checklist: [{ id: "s1", text: "Caso", done: false, due_on: "2026-02-30" }],
    });
    expect(badDate.ok).toBe(false);
    if (!badDate.ok) expect(badDate.errors.checklist).toMatch(/fecha/i);
  });
});

describe("getContactHref", () => {
  it("returns safe mailto: and https:// link descriptors and rejects unsafe values", () => {
    expect(getContactHref("ana@empresa.es")).toEqual({
      href: "mailto:ana@empresa.es",
      external: false,
    });
    expect(getContactHref("https://www.linkedin.com/in/ana")).toEqual({
      href: "https://www.linkedin.com/in/ana",
      external: true,
    });
    expect(getContactHref(null)).toBeNull();
    expect(getContactHref("   ")).toBeNull();
    expect(getContactHref("javascript:alert(1)")).toBeNull();
    expect(getContactHref("http://insecure.test")).toBeNull();
  });
});

describe("sanitizeStored", () => {
  it("keeps valid entries, drops invalid ones, fills ids and defaults missing checklist", () => {
    const items = sanitizeStored({
      version: 1,
      items: [
        { firm: "A" },
        { firm: "" },
        3,
        {
          firm: "B",
          id: "x",
          checklist: [{ id: "c1", text: "Caso", done: false, due_on: "2026-12-10" }],
        },
      ],
    });
    expect(items.map((i) => i.firm)).toEqual(["A", "B"]);
    expect(items[0]?.checklist).toEqual([]);
    expect(items[1]?.id).toBe("x");
    expect(items[1]?.checklist).toHaveLength(1);
    expect(items[1]?.next_step).toBe("Caso");
    expect(items[1]?.next_step_on).toBe("2026-12-10");
    expect(items[0]?.id).toBeTruthy();
  });
  it("defaults missing contact keys to null for legacy path.applications.v1 entries", () => {
    const items = sanitizeStored({
      version: 1,
      items: [
        { id: "legacy-1", firm: "McKinsey", stage: "enviada" },
        {
          id: "new-1",
          firm: "Bain",
          stage: "entrevista",
          contact_name: "Carlos Ruiz",
          contact_role: "Alumni",
          contact_url_or_email: "carlos@bain.com",
        },
      ],
    });
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      id: "legacy-1",
      contact_name: null,
      contact_role: null,
      contact_url_or_email: null,
    });
    expect(items[1]).toMatchObject({
      id: "new-1",
      contact_name: "Carlos Ruiz",
      contact_role: "Alumni",
      contact_url_or_email: "carlos@bain.com",
    });
  });
  it("returns [] for garbage", () => {
    expect(sanitizeStored("x")).toEqual([]);
    expect(sanitizeStored({ items: "no" })).toEqual([]);
  });
});

describe("parseStored", () => {
  it("parses valid JSON and returns [] for null, empty, or malformed input", () => {
    expect(parseStored(null)).toEqual([]);
    expect(parseStored("")).toEqual([]);
    expect(parseStored("{not json")).toEqual([]);
    const parsed = parseStored(JSON.stringify({ version: 1, items: [{ firm: "A", id: "id-1" }] }));
    expect(parsed.map((i) => i.firm)).toEqual(["A"]);
    expect(parsed[0]?.id).toBe("id-1");
  });
});

const app = (over: Partial<Application>): Application => ({
  id: "1",
  firm: "F",
  industry: null,
  role: null,
  stage: "enviada",
  applied_on: null,
  next_step: "Llamada",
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

describe("derive", () => {
  it("groups by stage keeping every stage key", () => {
    const g = groupByStage([app({ stage: "oferta" })]);
    expect(g.oferta).toHaveLength(1);
    expect(g.interes).toEqual([]);
  });
  it("lists overdue open steps before upcoming steps, soonest first, skipping descartada and overdue oferta", () => {
    const list = upcomingSteps(
      [
        app({ id: "a", next_step_on: "2026-12-10" }),
        app({ id: "b", next_step_on: "2026-12-02" }),
        app({ id: "c", next_step_on: "2026-12-20" }),
        app({ id: "d", next_step_on: "2026-11-30" }),
        app({ id: "d-old", next_step_on: "2026-11-25", stage: "entrevista" }),
        app({ id: "d-offer", next_step_on: "2026-11-28", stage: "oferta" }),
        app({ id: "d-drop", next_step_on: "2026-11-29", stage: "descartada" }),
        app({ id: "e", next_step_on: "2026-12-03", stage: "descartada" }),
        app({ id: "f", next_step_on: "2026-12-14" }),
      ],
      "2026-12-01",
    );
    expect(list.map((i) => i.id)).toEqual(["d-old", "d", "b", "a", "f"]);
  });
  it("derives active step, progress, and toggles checklist items cleanly", () => {
    const items = [
      { id: "1", text: "Revisar CV", done: false, due_on: null },
      { id: "2", text: "Test online", done: false, due_on: "2026-12-10" },
      { id: "3", text: "Caso", done: false, due_on: "2026-12-05" },
    ];
    expect(activeChecklistItem(items)?.id).toBe("3");
    expect(deriveNextStepFromChecklist(items)).toEqual({
      next_step: "Caso",
      next_step_on: "2026-12-05",
    });
    expect(checklistProgress(items)).toEqual({ done: 0, total: 3 });

    const step1 = toggleChecklistItem(items, "3");
    expect(step1.toggled?.done).toBe(true);
    expect(step1.next_step).toBe("Test online");
    expect(step1.next_step_on).toBe("2026-12-10");

    const step2 = toggleChecklistItem(step1.checklist, "2");
    expect(step2.next_step).toBe("Revisar CV");
    expect(step2.next_step_on).toBeNull();

    const step3 = toggleChecklistItem(step2.checklist, "1");
    expect(step3.next_step).toBeNull();
    expect(step3.next_step_on).toBeNull();
    expect(checklistProgress(step3.checklist)).toEqual({ done: 3, total: 3 });
  });
});

describe("moveApplication", () => {
  const validId = "11111111-1111-4111-8111-111111111111";

  function mockSupabase(currentAppliedOn: string | null) {
    const patches: Record<string, unknown>[] = [];
    const client = {
      auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) },
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: { applied_on: currentAppliedOn }, error: null }),
          }),
        }),
        update: (patch: Record<string, unknown>) => {
          patches.push(patch);
          return {
            eq: () => ({
              select: () => ({
                maybeSingle: async () => ({
                  data: app({
                    id: validId,
                    stage: patch.stage as Application["stage"],
                    applied_on: (patch.applied_on as string | undefined) ?? currentAppliedOn,
                  }),
                  error: null,
                }),
              }),
            }),
          };
        },
      }),
    };
    return { client, patches };
  }

  beforeEach(() => createClient.mockReset());

  it("fills applied_on when moving to enviada and applied_on is null", async () => {
    const { client, patches } = mockSupabase(null);
    createClient.mockResolvedValue(client);
    const res = await moveApplication(validId, "enviada", "2026-12-01");
    expect(res.error).toBeNull();
    expect(patches).toEqual([{ stage: "enviada", applied_on: "2026-12-01" }]);
    expect(res.item?.applied_on).toBe("2026-12-01");
  });

  it("does not overwrite an existing applied_on when moving back to enviada", async () => {
    const { client, patches } = mockSupabase("2026-11-10");
    createClient.mockResolvedValue(client);
    const res = await moveApplication(validId, "enviada", "2026-12-01");
    expect(res.error).toBeNull();
    expect(patches).toEqual([{ stage: "enviada" }]);
    expect(res.item?.applied_on).toBe("2026-11-10");
  });

  it("rejects an invalid appliedOn date and ignores appliedOn for other stages", async () => {
    const { client, patches } = mockSupabase(null);
    createClient.mockResolvedValue(client);
    const invalid = await moveApplication(validId, "enviada", "2026-02-31");
    expect(invalid.error).toBeTruthy();
    expect(patches).toHaveLength(0);

    const otherStage = await moveApplication(validId, "entrevista", "2026-12-01");
    expect(otherStage.error).toBeNull();
    expect(patches).toEqual([{ stage: "entrevista" }]);
  });
});

describe("importApplications", () => {
  beforeEach(() => createClient.mockReset());

  it("imports local applications including primary contact fields into Supabase", async () => {
    const inserted: unknown[] = [];
    let selectedCols = "";
    createClient.mockResolvedValue({
      auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) },
      from: () => ({
        insert: (rows: unknown[]) => {
          inserted.push(...rows);
          return {
            select: async (cols: string) => {
              selectedCols = cols;
              return {
                data: rows.map((r, i) => ({
                  ...(r as Record<string, unknown>),
                  id: `id-${i}`,
                  created_at: "2027-01-01T00:00:00Z",
                  updated_at: "2027-01-01T00:00:00Z",
                })),
                error: null,
              };
            },
          };
        },
      }),
    });

    const res = await importApplications([
      {
        firm: "McKinsey",
        stage: "entrevista",
        contact_name: "Ana López",
        contact_role: "Recruiter",
        contact_url_or_email: "ana@mckinsey.com",
      },
      { firm: "Legacy Corp", stage: "interes" },
    ]);

    expect(res.error).toBeNull();
    expect(selectedCols).toContain("contact_name");
    expect(selectedCols).toContain("contact_role");
    expect(selectedCols).toContain("contact_url_or_email");
    expect(inserted).toEqual([
      expect.objectContaining({
        firm: "McKinsey",
        contact_name: "Ana López",
        contact_role: "Recruiter",
        contact_url_or_email: "ana@mckinsey.com",
      }),
      expect.objectContaining({
        firm: "Legacy Corp",
        contact_name: null,
        contact_role: null,
        contact_url_or_email: null,
      }),
    ]);
    expect(res.items?.[0]).toMatchObject({
      firm: "McKinsey",
      contact_name: "Ana López",
      contact_role: "Recruiter",
      contact_url_or_email: "ana@mckinsey.com",
    });
  });
});

describe("toggleChecklistStep", () => {
  const validId = "11111111-1111-4111-8111-111111111111";

  function mockSupabase(initialChecklist: Application["checklist"]) {
    const patches: Record<string, unknown>[] = [];
    const client = {
      auth: { getUser: async () => ({ data: { user: { id: "u1" } } }) },
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: { checklist: initialChecklist }, error: null }),
          }),
        }),
        update: (patch: Record<string, unknown>) => {
          patches.push(patch);
          return {
            eq: () => ({
              select: () => ({
                maybeSingle: async () => ({
                  data: app({
                    id: validId,
                    checklist: patch.checklist as Application["checklist"],
                    next_step: patch.next_step as string | null,
                    next_step_on: patch.next_step_on as string | null,
                  }),
                  error: null,
                }),
              }),
            }),
          };
        },
      }),
    };
    return { client, patches };
  }

  beforeEach(() => createClient.mockReset());

  it("toggles an item by ID and promotes the next open step", async () => {
    const { client, patches } = mockSupabase([
      { id: "c1", text: "Test online", done: false, due_on: "2026-12-05" },
      { id: "c2", text: "Caso práctico", done: false, due_on: "2026-12-10" },
    ]);
    createClient.mockResolvedValue(client);

    const res = await toggleChecklistStep(validId, "c1");
    expect(res.error).toBeNull();
    expect(patches).toEqual([
      {
        checklist: [
          { id: "c1", text: "Test online", done: true, due_on: "2026-12-05" },
          { id: "c2", text: "Caso práctico", done: false, due_on: "2026-12-10" },
        ],
        next_step: "Caso práctico",
        next_step_on: "2026-12-10",
      },
    ]);
    expect(res.item?.next_step).toBe("Caso práctico");
  });

  it("rejects unknown item IDs and invalid application UUIDs", async () => {
    const { client, patches } = mockSupabase([
      { id: "c1", text: "Test online", done: false, due_on: null },
    ]);
    createClient.mockResolvedValue(client);

    expect((await toggleChecklistStep("not-a-uuid", "c1")).error).toBeTruthy();
    expect((await toggleChecklistStep(validId, "missing")).error).toBeTruthy();
    expect(patches).toHaveLength(0);
  });
});
