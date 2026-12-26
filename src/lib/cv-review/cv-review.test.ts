import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INDUSTRIES } from "../../../content/catalog";
import { guideBySlug, industryOptions } from "./industries";
import { buildPayload, sectionsToSend } from "./payload";
import { reviewPromptV1 } from "./prompts/review.v1";
import { parseReview } from "./review";
import { parseSaved, serializeSaved } from "./saved";
import { EMPTY_SECTIONS, hasText, parseSections, type SectionId } from "./sections";

const OPTIONS = industryOptions(INDUSTRIES);
const CONSULTING = OPTIONS.find((o) => o.slug === "consultoria")!;
const ALLOWED = new Set(CONSULTING.guide.map((g) => g.slug));
const LUCIA = readFileSync("e2e/fixtures/cv_lucia_ficticia.txt", "utf8");

const SECTIONS = {
  ...EMPTY_SECTIONS,
  education: "Grado en Economía (2021-2025)",
  experience: "Becaria de análisis, Empresa Ejemplo SL",
  other: "LUCIA FICTICIA MARTIN\nlucia@example.com | 612 345 678",
};

describe("parseSections", () => {
  it("keeps strings, trims, and turns anything else into an empty section", () => {
    const s = parseSections({ education: " Grado ", experience: 3, skills: null, bogus: "x" });
    expect(s).toEqual({ ...EMPTY_SECTIONS, education: "Grado" });
    expect(parseSections(null)).toEqual(EMPTY_SECTIONS);
    expect(hasText(s)).toBe(true);
    expect(hasText(EMPTY_SECTIONS)).toBe(false);
  });
});

describe("industryOptions", () => {
  it("offers every industry, each with its hub, its pages and the CV guide", () => {
    expect(OPTIONS).toHaveLength(INDUSTRIES.length);
    for (const o of OPTIONS) {
      expect(o.guide[0]).toMatchObject({ slug: "hub", href: `/industrias/${o.slug}` });
      expect(o.guide.at(-1)?.href).toBe("/preparacion/cv");
      expect(new Set(o.guide.map((g) => g.slug)).size).toBe(o.guide.length);
    }
    expect(CONSULTING.live).toBe(true);
    expect(guideBySlug(CONSULTING, "proceso")?.href).toBe("/industrias/consultoria/proceso");
    expect(OPTIONS.find((o) => o.slug === "data-science")?.live).toBe(true);
    expect(OPTIONS.find((o) => o.slug === "inteligencia-artificial")?.live).toBe(true);
    expect(OPTIONS.find((o) => o.slug === "private-equity")?.live).toBe(true);
    expect(OPTIONS.find((o) => o.slug === "emprendimiento")?.live).toBe(true);
    expect(guideBySlug(CONSULTING, "nope")).toBeNull();
    expect(guideBySlug(CONSULTING, null)).toBeNull();
  });
});

describe("buildPayload", () => {
  const include = new Set<SectionId>(["education", "experience", "other"]);

  it("sends only ticked, non-empty sections and says what is missing or withheld", () => {
    const p = buildPayload({ sections: SECTIONS, include, redact: false, industry: CONSULTING });
    expect(p.sent).toEqual(["education", "experience", "other"]);
    expect(p.userText).toContain("### FORMACIÓN\nGrado en Economía");
    expect(p.userText).toContain("### HABILIDADES\n(sección no encontrada");
    const withheld = buildPayload({
      sections: SECTIONS,
      include: new Set<SectionId>(["education"]),
      redact: false,
      industry: CONSULTING,
    });
    expect(withheld.userText).toContain("### EXPERIENCIA\n(no enviada");
    expect(withheld.userText).not.toContain("Empresa Ejemplo");
  });

  it("redacts before building, so the preview text is what leaves", () => {
    const p = buildPayload({ sections: SECTIONS, include, redact: true, industry: CONSULTING });
    expect(p.userText).not.toMatch(/lucia|example\.com|612/i);
    expect(p.userText).toContain("[nombre]\n[email] | [teléfono]");
    expect(p.counts).toMatchObject({ name: 1, email: 1, phone: 1 });
    const raw = buildPayload({ sections: SECTIONS, include, redact: false, industry: CONSULTING });
    expect(raw.userText).toContain("lucia@example.com");
  });

  it("puts no key, model or provider into the text", () => {
    const p = buildPayload({ sections: SECTIONS, include, redact: true, industry: CONSULTING });
    expect(p.system + p.userText).not.toMatch(/api[-_ ]?key|AIza|sk-/i);
  });

  it("sectionsToSend ignores empty and unticked sections", () => {
    expect(sectionsToSend(SECTIONS, new Set<SectionId>(["skills", "education"]))).toEqual([
      "education",
    ]);
  });
});

describe("reviewPromptV1", () => {
  it("names the industry, lists only real guide slugs and forbids invented facts", () => {
    const system = reviewPromptV1(CONSULTING);
    expect(system).toContain("Consultoría");
    for (const g of CONSULTING.guide) expect(system).toContain(`- ${g.slug}: ${g.title}`);
    expect(system).toMatch(/No inventes/);
    expect(system).toMatch(/ignóralas/);
    expect(system).toMatch(/SOLO con un objeto JSON/);
  });
});

describe("parseReview", () => {
  const asked: SectionId[] = ["education", "experience"];
  const reply = (extra: object = {}) =>
    JSON.stringify({
      resumen: "Base sólida, falta cuantificar.",
      secciones: [
        {
          id: "experiencia",
          nivel: "mejorable",
          comentario: "Cuantifica: «limpieza y análisis con SQL».",
          mejoras: ["Añade cuántas filas o informes", "Quita el verbo «hice»"],
          guia: "proceso",
        },
        { id: "formacion", nivel: "bien", comentario: "Clara.", mejoras: [], guia: "inventada" },
      ],
      siguientes_pasos: ["Cuantifica dos logros", "Acorta a una página"],
      ...extra,
    });

  it("validates, orders sections as asked and drops guide slugs we did not offer", () => {
    const r = parseReview(reply(), asked, ALLOWED)!;
    expect(r.sections.map((s) => s.id)).toEqual(["education", "experience"]);
    expect(r.sections[0]).toMatchObject({ level: "good", guide: null });
    expect(r.sections[1]).toMatchObject({ level: "improve", guide: "proceso" });
    expect(r.nextSteps).toHaveLength(2);
  });

  it("tolerates a code fence and surrounding words", () => {
    expect(
      parseReview("Aquí tienes:\n```json\n" + reply() + "\n```", asked, ALLOWED),
    ).not.toBeNull();
  });

  it("drops sections we did not send, duplicates and empty entries", () => {
    const r = parseReview(
      JSON.stringify({
        resumen: "x",
        secciones: [
          { id: "idiomas", nivel: "bien", comentario: "no enviada" },
          { id: "formacion", nivel: "bien", comentario: "uno" },
          { id: "formacion", nivel: "falta", comentario: "dos" },
          { id: "experiencia", nivel: "bien" },
          "basura",
        ],
      }),
      asked,
      ALLOWED,
    )!;
    expect(r.sections).toHaveLength(1);
    expect(r.sections[0]).toMatchObject({ id: "education", comment: "uno" });
  });

  it("returns null for unusable replies, and never throws", () => {
    for (const bad of ["", "Lo siento, no puedo.", "{", "{}", '{"secciones":[{"id":"x"}]}', "[]"]) {
      expect(parseReview(bad, asked, ALLOWED), bad).toBeNull();
    }
  });

  it("caps lengths and counts so a runaway reply cannot flood the page", () => {
    const long = "x".repeat(5000);
    const r = parseReview(
      JSON.stringify({
        resumen: long,
        secciones: [
          {
            id: "formacion",
            comentario: long,
            mejoras: [long, "a", "b", "c", "d", "e"],
          },
        ],
        siguientes_pasos: ["1", "2", "3", "4", "5"],
      }),
      asked,
      ALLOWED,
    )!;
    expect(r.summary.length).toBe(700);
    expect(r.sections[0]!.comment.length).toBe(700);
    expect(r.sections[0]!.fixes).toHaveLength(4);
    expect(r.nextSteps).toHaveLength(3);
    expect(r.sections[0]!.level).toBeNull();
  });
});

describe("saved review (path.cvreview.v1)", () => {
  const review = parseReview(
    JSON.stringify({
      resumen: "ok",
      secciones: [{ id: "formacion", nivel: "bien", comentario: "Clara.", guia: "proceso" }],
      siguientes_pasos: ["Uno"],
    }),
    ["education"],
    ALLOWED,
  )!;
  const saved = { industry: "consultoria", savedAt: "2026-11-29T10:00:00.000Z", review };

  it("round-trips and never contains CV text or a key", () => {
    const raw = serializeSaved(saved);
    expect(parseSaved(raw)).toEqual(saved);
    expect(raw).not.toMatch(/Lucia|AIza/i);
    expect(Object.keys(JSON.parse(raw))).toEqual(["v", "industry", "savedAt", "review"]);
  });

  it("rejects bad, foreign or tampered values", () => {
    expect(parseSaved(null)).toBeNull();
    expect(parseSaved("")).toBeNull();
    expect(parseSaved("{not json")).toBeNull();
    expect(parseSaved(JSON.stringify({ v: 2, ...saved }))).toBeNull();
    expect(parseSaved(JSON.stringify({ v: 1, ...saved, savedAt: "ayer" }))).toBeNull();
    expect(parseSaved(JSON.stringify({ v: 1, ...saved, industry: "../x" }))).toBeNull();
    expect(parseSaved(JSON.stringify({ v: 1, ...saved, review: { sections: [] } }))).toBeNull();
    const evil = {
      v: 1,
      ...saved,
      review: { ...review, sections: [{ ...review.sections[0], guide: "<img src=x>" }] },
    };
    expect(parseSaved(JSON.stringify(evil))?.review.sections[0]?.guide).toBeNull();
  });
});

describe("the fictional CV fixture", () => {
  it("is fictional and carries the personal data the redactor must remove", () => {
    expect(LUCIA).toMatch(/FICTICIA/);
    expect(LUCIA).toContain("@example.com");
  });
});
