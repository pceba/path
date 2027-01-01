import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { fetchTargetIndustries, normalizeTargetIndustries } from "./target-industries";

describe("normalizeTargetIndustries", () => {
  it("normalizes canonical Spanish slugs and Rust engine IDs while deduplicating in order", () => {
    const res = normalizeTargetIndustries([
      "consultoria",
      "consulting",
      "  AI ",
      "banca-de-inversion",
      "investment-banking",
      "big-law",
      "unknown-sector",
      "",
      null,
      42,
    ]);

    expect(res).toEqual({
      slugs: ["consultoria", "inteligencia-artificial", "banca-de-inversion", "big-law"],
      engine: ["consulting", "ai", "investment-banking", "big-law"],
    });
  });

  it("returns empty arrays for null, undefined, or empty inputs", () => {
    expect(normalizeTargetIndustries(null)).toEqual({ slugs: [], engine: [] });
    expect(normalizeTargetIndustries(undefined)).toEqual({ slugs: [], engine: [] });
    expect(normalizeTargetIndustries([])).toEqual({ slugs: [], engine: [] });
  });
});

describe("fetchTargetIndustries", () => {
  function mockClient(response: { data: unknown; error: unknown }) {
    const maybeSingle = vi.fn(async () => response);
    const eq = vi.fn(() => ({ maybeSingle }));
    const select = vi.fn(() => ({ eq }));
    const from = vi.fn(() => ({ select }));
    return {
      client: { from } as unknown as SupabaseClient,
      from,
      select,
      eq,
    };
  }

  it("reads profiles.target_industries for the signed-in user through RLS and normalizes values", async () => {
    const sb = mockClient({
      data: { target_industries: ["consultoria", "ai", "unknown"] },
      error: null,
    });

    const result = await fetchTargetIndustries(sb.client, "user-123");

    expect(sb.from).toHaveBeenCalledWith("profiles");
    expect(sb.select).toHaveBeenCalledWith("target_industries");
    expect(sb.eq).toHaveBeenCalledWith("id", "user-123");
    expect(result).toEqual({
      slugs: ["consultoria", "inteligencia-artificial"],
      engine: ["consulting", "ai"],
    });
  });

  it("fails closed to empty arrays on query errors or missing rows", async () => {
    const errored = mockClient({ data: null, error: { message: "rls denied" } });
    expect(await fetchTargetIndustries(errored.client, "user-123")).toEqual({
      slugs: [],
      engine: [],
    });

    const empty = mockClient({ data: null, error: null });
    expect(await fetchTargetIndustries(empty.client, "user-123")).toEqual({
      slugs: [],
      engine: [],
    });
  });
});
