import { describe, expect, it } from "vitest";
import { savedToApplicationDraft } from "./derive";
import { parseStored, sanitizeStored, serialize, withoutSaved, withSaved } from "./store";
import { MAX_SAVED, REF_MAX, type SavedItem } from "./types";
import { draftFromPosting, isWebLink, validateSaved } from "./validate";
import { validateDraft } from "@/lib/tracker/validate";

const item = (ref: string, title = "Analyst"): SavedItem => ({
  kind: "posting",
  ref,
  data: { title, company: "Firma" },
  created_at: "2026-12-02T10:00:00.000Z",
});

describe("isWebLink", () => {
  it("accepts https and http links up to the column limit", () => {
    expect(isWebLink("https://example.test/a")).toBe(true);
    expect(isWebLink("http://example.test/a")).toBe(true);
    expect(isWebLink(`https://example.test/${"x".repeat(REF_MAX - 21)}`)).toBe(true);
  });
  it("rejects anything else, so a saved link can go in an href", () => {
    for (const bad of ["", "javascript:alert(1)", "data:text/html,x", "a-item", "//x.test"]) {
      expect(isWebLink(bad)).toBe(false);
    }
    expect(isWebLink(`https://example.test/${"x".repeat(REF_MAX)}`)).toBe(false);
  });
});

describe("validateSaved", () => {
  it("keeps the link, the title and the company, trimmed", () => {
    expect(
      validateSaved({
        ref: " https://example.test/1 ",
        data: { title: " Intern ", company: " X " },
      }),
    ).toEqual({
      ok: true,
      value: { ref: "https://example.test/1", data: { title: "Intern", company: "X" } },
    });
  });
  it("drops every other field: nothing beyond the link, title and company is stored", () => {
    const checked = validateSaved({
      ref: "https://example.test/1",
      data: { title: "Intern", company: "X", description: "long text", email: "a@b.c" },
      notes: "mine",
    });
    expect(checked.ok && checked.value).toEqual({
      ref: "https://example.test/1",
      data: { title: "Intern", company: "X" },
    });
  });
  it("rejects an unusable link or an empty title", () => {
    expect(validateSaved({ ref: "nope", data: { title: "T", company: "C" } }).ok).toBe(false);
    expect(
      validateSaved({ ref: "https://example.test/1", data: { title: " ", company: "C" } }).ok,
    ).toBe(false);
    expect(validateSaved(null).ok).toBe(false);
    expect(validateSaved("x").ok).toBe(false);
  });
  it("cuts long titles and companies to the limits", () => {
    const checked = validateSaved({
      ref: "https://example.test/1",
      data: { title: "t".repeat(500), company: "c".repeat(500) },
    });
    expect(
      checked.ok && [checked.value.data.title.length, checked.value.data.company.length],
    ).toEqual([200, 120]);
  });
  it("builds the draft of a posting from its own fields", () => {
    const checked = draftFromPosting({
      source_url: "https://example.test/9",
      title: "Analyst",
      company: "Firma",
    });
    expect(checked.ok && checked.value.ref).toBe("https://example.test/9");
  });
});

describe("local store", () => {
  it("round-trips and keeps one entry per link", () => {
    const raw = serialize([item("https://example.test/1"), item("https://example.test/1")]);
    expect(parseStored(raw).map((i) => i.ref)).toEqual(["https://example.test/1"]);
  });
  it("tolerates garbage and hand-edited entries", () => {
    expect(parseStored(null)).toEqual([]);
    expect(parseStored("{not json")).toEqual([]);
    expect(sanitizeStored({ items: "no" })).toEqual([]);
    expect(
      sanitizeStored({
        items: [item("https://example.test/1"), { ref: "javascript:x", data: { title: "t" } }, 3],
      }).map((i) => i.ref),
    ).toEqual(["https://example.test/1"]);
  });
  it("adds once, newest first, and removes by link", () => {
    const a = item("https://example.test/a");
    const b = item("https://example.test/b");
    const list = withSaved(withSaved([], a), b);
    expect(list.map((i) => i.ref)).toEqual([b.ref, a.ref]);
    expect(withSaved(list, a)).toBe(list);
    expect(withoutSaved(list, a.ref).map((i) => i.ref)).toEqual([b.ref]);
  });
  it("never holds more than the cap", () => {
    let list: SavedItem[] = [];
    for (let i = 0; i < MAX_SAVED + 20; i++)
      list = withSaved(list, item(`https://example.test/${i}`));
    expect(list).toHaveLength(MAX_SAVED);
    expect(list[0]?.ref).toBe(`https://example.test/${MAX_SAVED + 19}`);
  });
});

describe("«Añadir a candidaturas» from a saved posting", () => {
  it("is a valid tracker draft at the stage «Me interesa»", () => {
    const checked = validateDraft(savedToApplicationDraft(item("https://example.test/1")));
    expect(checked.ok && checked.value).toMatchObject({
      firm: "Firma",
      role: "Analyst",
      stage: "interes",
      url: "https://example.test/1",
    });
  });
  it("leaves out an http link instead of failing the whole add", () => {
    const checked = validateDraft(savedToApplicationDraft(item("http://example.test/1")));
    expect(checked.ok && checked.value.url).toBeNull();
  });
});
