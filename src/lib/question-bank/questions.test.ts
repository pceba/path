import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { INDUSTRIES } from "../../../content/catalog";
import { DEMO } from "../practice/demo";
import { getMode, MODES } from "../practice/modes";
import {
  bankHref,
  countByType,
  filterQuestions,
  findQuestion,
  fold,
  hasOwnQuestions,
  parseType,
  practiceHref,
  QUESTIONS,
  rubricOf,
} from "./questions";

const PRACTICE = join(process.cwd(), "src", "lib", "practice");
const read = (file: string) => fold(readFileSync(join(PRACTICE, file), "utf8"));
const demoText = fold(JSON.stringify(DEMO));

describe("bank data", () => {
  it("has unique ids and a real practice mode for every question", () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    const modes = new Set(MODES.map((m) => m.id));
    for (const q of QUESTIONS) expect(modes.has(q.mode)).toBe(true);
  });

  it("only names industries the catalog has, so a removed industry cannot linger", () => {
    const slugs = new Set<string>(INDUSTRIES.map((i) => i.slug));
    for (const q of QUESTIONS) for (const s of q.industries) expect(slugs.has(s)).toBe(true);
  });

  it("matches the practice family of each mode", () => {
    const family = { caso: "caso", tecnicas: "tecnica", comportamiento: "comportamiento" } as const;
    for (const q of QUESTIONS) expect(q.type).toBe(family[getMode(q.mode).family]);
  });

  it("puts each case under the industry its practice guide belongs to", () => {
    for (const q of QUESTIONS.filter((x) => x.type === "caso")) {
      const slug = /^\/industrias\/([^/]+)\//.exec(getMode(q.mode).guide.href)?.[1];
      expect(q.industries).toEqual([slug]);
    }
  });

  it("keeps every question tied to its source: the demo or the prompt it came from", () => {
    for (const q of QUESTIONS) {
      const source = q.origin.file === "demo.ts" ? demoText : read(q.origin.file);
      expect(source, q.id).toContain(fold(q.origin.snippet));
    }
  });

  it("uses the demo text verbatim for questions that come from the demo", () => {
    for (const q of QUESTIONS.filter((x) => x.origin.file === "demo.ts")) {
      expect(demoText, q.id).toContain(fold(q.text));
    }
  });

  it("writes no model answers and no figures of its own in the questions", () => {
    for (const q of QUESTIONS.filter((x) => x.origin.file !== "demo.ts")) {
      expect(q.text, q.id).not.toMatch(/\d/);
    }
  });

  it("scores each question with the four criteria of its practice exercise", () => {
    for (const q of QUESTIONS) {
      expect(rubricOf(q)).toBe(getMode(q.mode).rubric);
      expect(rubricOf(q)).toHaveLength(4);
    }
  });
});

describe("filtering", () => {
  it("returns everything without filters", () => {
    expect(filterQuestions({})).toHaveLength(QUESTIONS.length);
  });

  it("an industry gets its own questions plus the any-industry ones", () => {
    const got = filterQuestions({ industry: "consultoria" });
    expect(got.some((q) => q.type === "caso")).toBe(true);
    expect(got.some((q) => q.type === "comportamiento")).toBe(true);
    expect(got.some((q) => q.type === "tecnica")).toBe(false);
  });

  it("covers all 7 industries with their own domain-specific questions", () => {
    expect(INDUSTRIES).toHaveLength(7);
    for (const industry of INDUSTRIES) {
      expect(hasOwnQuestions(industry.slug), industry.slug).toBe(true);
    }

    const bigLaw = filterQuestions({ industry: "big-law" });
    expect(bigLaw.some((q) => q.type === "caso")).toBe(true);
    expect(bigLaw.some((q) => q.type === "comportamiento")).toBe(true);

    const ai = filterQuestions({ industry: "inteligencia-artificial" });
    expect(ai.some((q) => q.type === "tecnica")).toBe(true);

    const ds = filterQuestions({ industry: "data-science" });
    expect(ds.some((q) => q.type === "tecnica")).toBe(true);

    const startup = filterQuestions({ industry: "emprendimiento" });
    expect(startup.some((q) => q.type === "caso")).toBe(true);
  });

  it("an industry and a type with nothing in common gives an honest empty list", () => {
    expect(filterQuestions({ industry: "big-law", type: "tecnica" })).toEqual([]);
    expect(filterQuestions({ industry: "emprendimiento", type: "tecnica" })).toEqual([]);
  });

  it("matches text without accents or case, over topic and question", () => {
    expect(filterQuestions({ text: "AMORTIZACION" }).length).toBeGreaterThan(0);
    expect(filterQuestions({ text: "  wacc " }).map((q) => q.id)).toContain("tecnica-dcf");
    expect(filterQuestions({ text: "zzz no existe" })).toEqual([]);
  });

  it("counts types under an industry", () => {
    const c = countByType("banca-de-inversion");
    expect(c.caso).toBe(1);
    expect(c.tecnica).toBeGreaterThan(0);
    expect(c.comportamiento).toBeGreaterThan(0);
  });
});

describe("urls", () => {
  it("parses a type only when it is known", () => {
    expect(parseType("tecnica")).toBe("tecnica");
    expect(parseType("otra")).toBeUndefined();
    expect(parseType(undefined)).toBeUndefined();
  });

  it("builds a bank url leaving empty filters out", () => {
    expect(bankHref("/x", {})).toBe("/x");
    expect(bankHref("/x", { industria: "big-law", q: "equipo uno" })).toBe(
      "/x?industria=big-law&q=equipo+uno",
    );
  });

  it("links to the practice page with the mode and question id", () => {
    const q = QUESTIONS.find((x) => x.id === "tecnica-dcf")!;
    expect(practiceHref(q)).toBe("/preparacion/practica-ia?modo=tecnicas&pregunta=tecnica-dcf");
  });

  it("finds a question by id and returns undefined for unknown or empty ids", () => {
    const found = findQuestion("tecnica-dcf");
    expect(found).toBeDefined();
    expect(found?.id).toBe("tecnica-dcf");
    expect(found?.mode).toBe("tecnicas");
    expect(findQuestion("no-existe")).toBeUndefined();
    expect(findQuestion("")).toBeUndefined();
    expect(findQuestion(undefined)).toBeUndefined();
  });
});
