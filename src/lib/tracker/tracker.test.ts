import { beforeEach, describe, expect, it, vi } from "vitest";
import { groupByStage, upcomingSteps } from "./derive";
import { parseStored, sanitizeStored } from "./store";
import type { Application } from "./types";
import { validateDraft } from "./validate";

const createClient = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: () => createClient() }));

import { moveApplication } from "./actions";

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
});

describe("sanitizeStored", () => {
  it("keeps valid entries, drops invalid ones, fills ids", () => {
    const items = sanitizeStored({
      version: 1,
      items: [{ firm: "A" }, { firm: "" }, 3, { firm: "B", id: "x" }],
    });
    expect(items.map((i) => i.firm)).toEqual(["A", "B"]);
    expect(items[1]?.id).toBe("x");
    expect(items[0]?.id).toBeTruthy();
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
  url: null,
  notes: null,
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
