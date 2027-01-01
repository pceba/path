import { describe, expect, it } from "vitest";
import { COMPANIES } from "@/lib/companies/data";
import {
  parseStoredFollowed,
  sanitizeStoredFollowed,
  serializeFollowed,
  withFollowed,
  withoutFollowed,
} from "./companies-store";
import { MAX_FOLLOWED, type FollowedCompany } from "./companies-types";
import { isKnownCompanySlug, validateFollowedCompany } from "./companies-validate";

const sample = (slug: string, name = "McKinsey & Company"): FollowedCompany => ({
  kind: "company",
  ref: slug,
  data: { name, kind: "Consultoría estratégica" },
  created_at: "2027-01-01T10:00:00.000Z",
});

describe("validateFollowedCompany", () => {
  it("accepts every curated company slug and derives canonical name and kind", () => {
    const first = COMPANIES[0]!;
    expect(isKnownCompanySlug(first.slug)).toBe(true);
    expect(validateFollowedCompany(first.slug)).toEqual({
      ok: true,
      value: {
        ref: first.slug,
        data: { name: first.name, kind: first.kind },
      },
    });
  });

  it("ignores untrusted extra fields and overwrites spoofed name/kind with canonical data", () => {
    const checked = validateFollowedCompany({
      ref: " mckinsey ",
      data: { name: "Spoofed", kind: "Other", notes: "private note", cv: "secret" },
      extra: "ignored",
    });
    expect(checked).toEqual({
      ok: true,
      value: {
        ref: "mckinsey",
        data: { name: "McKinsey & Company", kind: "Consultoría estratégica" },
      },
    });
  });

  it("rejects unknown slugs and malformed inputs", () => {
    for (const bad of ["", "not-a-company", "../etc/passwd", "javascript:alert(1)", null, 42]) {
      expect(isKnownCompanySlug(bad)).toBe(false);
      expect(validateFollowedCompany(bad).ok).toBe(false);
    }
  });
});

describe("followed companies local store", () => {
  it("round-trips and deduplicates by slug", () => {
    const raw = serializeFollowed([sample("mckinsey"), sample("mckinsey")]);
    expect(parseStoredFollowed(raw).map((i) => i.ref)).toEqual(["mckinsey"]);
  });

  it("tolerates malformed storage payloads and drops invalid slugs or extra fields", () => {
    expect(parseStoredFollowed(null)).toEqual([]);
    expect(parseStoredFollowed("{bad json")).toEqual([]);
    expect(sanitizeStoredFollowed({ items: "no" })).toEqual([]);
    const cleaned = sanitizeStoredFollowed({
      items: [
        {
          kind: "company",
          ref: "mckinsey",
          data: { name: "McKinsey & Company", kind: "Consultoría estratégica", notes: "nope" },
          created_at: "2027-01-01T10:00:00.000Z",
        },
        { ref: "BAD SLUG!", data: { name: "Nope", kind: "Other" } },
        { ref: "bcg", data: { name: "", kind: "Consultoría" } },
        123,
      ],
    });
    expect(cleaned).toEqual([sample("mckinsey")]);
  });

  it("adds once, newest first, removes by slug, and enforces MAX_FOLLOWED", () => {
    const a = sample("mckinsey", "McKinsey & Company");
    const b = sample("bcg", "Boston Consulting Group");
    const list = withFollowed(withFollowed([], a), b);
    expect(list.map((i) => i.ref)).toEqual(["bcg", "mckinsey"]);
    expect(withFollowed(list, a)).toBe(list);
    expect(withoutFollowed(list, "mckinsey").map((i) => i.ref)).toEqual(["bcg"]);

    let capped: FollowedCompany[] = [];
    for (let i = 0; i < MAX_FOLLOWED + 15; i++) {
      capped = withFollowed(capped, sample(`firm-${i}`, `Firm ${i}`));
    }
    expect(capped).toHaveLength(MAX_FOLLOWED);
    expect(capped[0]?.ref).toBe(`firm-${MAX_FOLLOWED + 14}`);
  });
});
