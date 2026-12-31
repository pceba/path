import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { COMPANIES } from "@/lib/companies/data";
import {
  buildCompaniesQuery,
  buildQuery,
  COLUMNS,
  COMPANY_POSTINGS_LIMIT,
  fetchCompaniesPostings,
  fetchPostings,
} from "./query";
import { parseFilters, sourceLabel } from "./types";

describe("parseFilters", () => {
  it("keeps known values and drops everything else", () => {
    expect(
      parseFilters({ industria: "data-science", nivel: "junior", ciudad: "Madrid", remoto: "1" }),
    ).toEqual({ industry: "data-science", level: "junior", city: "Madrid", remote: true });
    expect(
      parseFilters({ industria: "x;drop table", nivel: ["intern", "junior"], ciudad: "Narnia" }),
    ).toEqual({ industry: undefined, level: "intern", city: undefined, remote: undefined });
  });
});

describe("buildQuery", () => {
  it("always asks for active rows and adds only the chosen filters", () => {
    const base = new URLSearchParams(buildQuery({}));
    expect(base.get("active")).toBe("eq.true");
    expect(base.has("industry")).toBe(false);
    const q = new URLSearchParams(buildQuery({ industry: "data-science", remote: true }));
    expect(q.get("industry")).toBe("eq.data-science");
    expect(q.get("remote")).toBe("eq.true");
  });
});

describe("COLUMNS", () => {
  it("selects every field the Rust engine's Posting requires", () => {
    // /encaje passes these rows to the WASM `rank`; serde rejects a missing field (wave 5b I0).
    const generated = readFileSync(
      path.join(process.cwd(), "src/lib/generated/Posting.ts"),
      "utf8",
    );
    const body = generated.slice(generated.indexOf("export type Posting = {"));
    const fields = [...body.matchAll(/(\w+): /g)].map((m) => m[1]);
    expect(fields.length).toBeGreaterThan(5);
    const selected = COLUMNS.split(",");
    for (const field of fields) expect(selected).toContain(field);
  });
});

describe("fetchPostings", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("returns unconfigured when Supabase is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    const spy = vi.fn();
    expect(await fetchPostings({}, spy as unknown as typeof fetch)).toEqual({
      status: "unconfigured",
      postings: [],
    });
    expect(spy).not.toHaveBeenCalled();
  });

  it("returns ok with rows on 2xx responses", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://p.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    const ok = vi.fn().mockResolvedValue({ ok: true, json: async () => [{ id: "1" }] });
    const result = await fetchPostings({}, ok as unknown as typeof fetch);
    expect(result.status).toBe("ok");
    expect(result.postings).toHaveLength(1);
  });

  it("returns error on HTTP failures, invalid payloads, and network exceptions", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://p.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
    const bad = vi.fn().mockResolvedValue({ ok: false, status: 401 });
    expect(await fetchPostings({}, bad as unknown as typeof fetch)).toEqual({
      status: "error",
      postings: [],
    });
    const nonArray = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ error: "bad" }) });
    expect(await fetchPostings({}, nonArray as unknown as typeof fetch)).toEqual({
      status: "error",
      postings: [],
    });
    const boom = vi.fn().mockRejectedValue(new Error("down"));
    expect(await fetchPostings({}, boom as unknown as typeof fetch)).toEqual({
      status: "error",
      postings: [],
    });
    quiet.mockRestore();
  });

  it("normalises a pasted /rest/v1/ suffix and keeps publishable keys out of Bearer", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://p.supabase.co/rest/v1/");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
    const ok = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
    await fetchPostings({}, ok as unknown as typeof fetch);
    expect(ok).toHaveBeenCalledWith(
      expect.stringMatching(/^https:\/\/p\.supabase\.co\/rest\/v1\/postings\?/),
      expect.objectContaining({ headers: { apikey: "sb_publishable_test" } }),
    );
  });

  it("sends legacy JWT anon keys in both headers", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://p.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "eyJtest");
    const ok = vi.fn().mockResolvedValue({ ok: true, json: async () => [] });
    await fetchPostings({}, ok as unknown as typeof fetch);
    expect(ok).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: { apikey: "eyJtest", Authorization: "Bearer eyJtest" },
      }),
    );
  });
});

describe("buildCompaniesQuery", () => {
  it("builds a bounded single-company query using eq for short names and ilike for longer names", () => {
    const q = new URLSearchParams(buildCompaniesQuery(["EY", "Ernst & Young"]));
    expect(q.get("select")).toBe(COLUMNS);
    expect(q.get("active")).toBe("eq.true");
    expect(q.get("order")).toBe("posted_at.desc.nullslast,first_seen_at.desc");
    expect(q.get("limit")).toBe(String(COMPANY_POSTINGS_LIMIT));
    expect(q.get("or")).toBe('(company.eq."EY",company.ilike."*Ernst & Young*")');
  });

  it("strips special PostgREST characters, deduplicates names, and returns empty string when blank", () => {
    expect(buildCompaniesQuery([])).toBe("");
    expect(buildCompaniesQuery(["   ", '(*%")'])).toBe("");
    const q = new URLSearchParams(buildCompaniesQuery(['Deloitte*"', "Deloitte", "  Deloitte  "]));
    expect(q.get("or")).toBe('(company.ilike."*Deloitte*")');
  });

  it("bounds custom row limits between 1 and COMPANY_POSTINGS_LIMIT", () => {
    expect(new URLSearchParams(buildCompaniesQuery(["Deloitte"], 10)).get("limit")).toBe("10");
    expect(new URLSearchParams(buildCompaniesQuery(["Deloitte"], 200)).get("limit")).toBe("20");
    expect(new URLSearchParams(buildCompaniesQuery(["Deloitte"], 0)).get("limit")).toBe("1");
    expect(new URLSearchParams(buildCompaniesQuery(["Deloitte"], -5)).get("limit")).toBe("1");
    expect(new URLSearchParams(buildCompaniesQuery(["Deloitte"], Number.NaN)).get("limit")).toBe(
      "20",
    );
  });

  it("scopes every tracked company profile to at most 5 terms and preserves short exact matches", () => {
    const eqTerms: string[] = [];
    const ilikeTerms: string[] = [];

    for (const company of COMPANIES) {
      const names = [company.name, ...(company.aliases ?? [])];
      const q = new URLSearchParams(buildCompaniesQuery(names));
      expect(Number(q.get("limit"))).toBeLessThanOrEqual(20);
      const or = q.get("or") ?? "";
      expect(or.startsWith("(") && or.endsWith(")")).toBe(true);
      const terms = or.slice(1, -1).split(",");
      expect(terms.length).toBeGreaterThanOrEqual(1);
      expect(terms.length).toBeLessThanOrEqual(5);
      for (const term of terms) {
        if (term.startsWith("company.eq.")) eqTerms.push(term);
        else if (term.startsWith("company.ilike.")) ilikeTerms.push(term);
        else throw new Error(`Unexpected term: ${term}`);
      }
    }

    expect(eqTerms.sort()).toEqual(
      ["BCG", "BSC", "EQT", "EY", "MCH", "PwC"].map((n) => `company.eq."${n}"`).sort(),
    );
    expect(ilikeTerms).toHaveLength(89);
  });
});

describe("fetchCompaniesPostings", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("returns empty without fetching when names are empty or sanitized away", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://p.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    const spy = vi.fn();
    expect(await fetchCompaniesPostings([], 20, spy as unknown as typeof fetch)).toEqual([]);
    expect(await fetchCompaniesPostings(["***", "  "], 20, spy as unknown as typeof fetch)).toEqual(
      [],
    );
    expect(spy).not.toHaveBeenCalled();
  });

  it("fetches scoped company postings with bounded limit and 1800s revalidation", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://p.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    const ok = vi.fn().mockResolvedValue({ ok: true, json: async () => [{ id: "1" }] });

    const rows = await fetchCompaniesPostings(
      ["Santander CIB", "Banco Santander"],
      15,
      ok as unknown as typeof fetch,
    );

    expect(rows).toHaveLength(1);
    expect(ok).toHaveBeenCalledTimes(1);
    const [url, init] = ok.mock.calls[0] as [
      string,
      RequestInit & { next?: { revalidate: number } },
    ];
    const parsed = new URL(url);
    expect(parsed.pathname).toBe("/rest/v1/postings");
    expect(parsed.searchParams.get("active")).toBe("eq.true");
    expect(parsed.searchParams.get("limit")).toBe("15");
    expect(parsed.searchParams.get("order")).toBe("posted_at.desc.nullslast,first_seen_at.desc");
    expect(parsed.searchParams.get("or")).toBe(
      '(company.ilike."*Santander CIB*",company.ilike."*Banco Santander*")',
    );
    expect(init.next).toEqual({ revalidate: 1800 });
  });
});

describe("sourceLabel", () => {
  it("names aggregators and falls back to the employer's own board", () => {
    expect(sourceLabel({ source: "remotive", company: "X" }).name).toBe("Remotive");
    expect(sourceLabel({ source: "greenhouse", company: "Celonis" }).name).toContain("Celonis");
  });
});
