import { describe, expect, it } from "vitest";
import { feedbackRequest, parseFeedback } from "./feedback";
import { DEMO } from "./demo";
import { DEFAULT_DEMO, DEMO_LOADERS } from "./demo-loader";
import { DEMO_FEEDBACK } from "./demo-feedback";
import { modesOf } from "./mode-meta";
import { loadModeRuntime } from "./mode-runtime";
import { getMode, MODES, START_MESSAGE } from "./modes";
import { transcriptText } from "./transcript";

const mode = getMode("consultoria");

describe("modes", () => {
  it("has nine modes, each with a Spanish prompt, a rubric of four and the start convention", () => {
    expect(MODES.map((m) => m.id)).toEqual([
      "consultoria",
      "mercado",
      "rentabilidad",
      "fusiones",
      "legal",
      "startup",
      "tecnicas",
      "iadatos",
      "comportamiento",
    ]);
    for (const m of MODES) {
      expect(m.id).toMatch(/^[a-z]+$/);
      expect(m.rubric).toHaveLength(4);
      expect(new Set(m.rubric.map((c) => c.id)).size).toBe(4);
      expect(m.guide.href).toMatch(/^\/industrias\//);
      expect(m.short.length).toBeLessThanOrEqual(14);
      expect(m.system).toContain(START_MESSAGE);
      expect(m.system).toContain("No inventes datos reales");
      expect(m.promptVersion).toMatch(/\.v\d+$/);
    }
  });
});

describe("mode families and demo previews", () => {
  it("groups cases (6), technicals (2), and behavioural (1) cleanly", () => {
    expect(modesOf("caso").map((m) => m.id)).toEqual([
      "consultoria",
      "mercado",
      "rentabilidad",
      "fusiones",
      "legal",
      "startup",
    ]);
    expect(modesOf("tecnicas").map((m) => m.id)).toEqual(["tecnicas", "iadatos"]);
    expect(modesOf("comportamiento").map((m) => m.id)).toEqual(["comportamiento"]);
  });

  it("has a demo and sample feedback matching the rubric for every mode", () => {
    for (const m of MODES) {
      expect(DEMO[m.id].length).toBeGreaterThanOrEqual(3);
      expect(m.system).toContain("ficticio");

      const sample = DEMO_FEEDBACK[m.id];
      expect(sample.summary.trim().length).toBeGreaterThan(20);
      expect(sample.nextSteps.length).toBeGreaterThanOrEqual(2);
      expect(sample.criteria.map((c) => c.id)).toEqual(m.rubric.map((c) => c.id));
      expect(sample.criteria.map((c) => c.label)).toEqual(m.rubric.map((c) => c.label));
      for (const c of sample.criteria) {
        expect(c.score).toBeGreaterThanOrEqual(1);
        expect(c.score).toBeLessThanOrEqual(5);
        expect(c.comment.trim().length).toBeGreaterThan(10);
      }
    }
  });
});

describe("parseFeedback", () => {
  const good = JSON.stringify({
    resumen: "Buen inicio.",
    criterios: [
      { id: "estructura", puntuacion: 4, comentario: "Ordenaste en ingresos y costes." },
      { id: "calculo", puntuacion: 9, comentario: "" },
      { id: "sintesis", puntuacion: 2, comentario: "Sin recomendación." },
    ],
    siguientes_pasos: ["Practica estimaciones", "Resume en 30 segundos", 7],
  });

  it("clamps scores, leaves missing criteria unrated and keeps rubric order", () => {
    const f = parseFeedback(good, mode)!;
    expect(f.criteria.map((c) => c.id)).toEqual(mode.rubric.map((c) => c.id));
    expect(f.criteria.map((c) => c.score)).toEqual([4, 5, 2, 0]);
    expect(f.nextSteps).toEqual(["Practica estimaciones", "Resume en 30 segundos"]);
  });

  it("finds JSON inside a code fence or surrounding prose", () => {
    expect(parseFeedback("Aquí está:\n```json\n" + good + "\n```", mode)).not.toBeNull();
  });

  it("returns null for unusable replies", () => {
    expect(parseFeedback("lo siento, no puedo", mode)).toBeNull();
    expect(parseFeedback('{"criterios": []}', mode)).toBeNull();
  });
});

describe("feedbackRequest and transcript", () => {
  const messages = [
    { role: "user" as const, content: START_MESSAGE },
    { role: "assistant" as const, content: "Caso: una panadería." },
    { role: "user" as const, content: "Preguntaría por el objetivo." },
  ];

  it("leaves the start marker out of the transcript sent for feedback", () => {
    const req = feedbackRequest(mode, messages);
    const body = req.messages[0]!.content;
    expect(body).not.toContain(START_MESSAGE);
    expect(body).toContain("ENTREVISTADOR: Caso: una panadería.");
    expect(req.system).toContain("estructura");
  });

  it("writes a plain-text download without the marker and with the feedback", () => {
    const f = parseFeedback(
      JSON.stringify({
        resumen: "Ok",
        criterios: [{ id: "estructura", puntuacion: 3, comentario: "x" }],
      }),
      mode,
    );
    const text = transcriptText(mode, messages, f, new Date("2026-11-28T10:00:00Z"));
    expect(text).toContain("Fecha: 2026-11-28\nGuion: consultoria.v1");
    expect(text).not.toContain(START_MESSAGE);
    expect(text).toContain("TÚ:\nPreguntaría por el objetivo.");
    expect(text).toContain("Estructura: 3/5");
    expect(text).toContain("Cálculo: sin evaluar");
  });
});

describe("dynamic mode runtime and demo loaders", () => {
  it("loads every mode runtime matching the synchronous MODES catalogue", async () => {
    for (const m of MODES) {
      const loaded = await loadModeRuntime(m.id);
      expect(loaded).toEqual(m);
    }
  });

  it("loads every mode demo transcript matching DEMO and keeps consultoria inline", async () => {
    expect(DEFAULT_DEMO).toEqual(DEMO.consultoria);
    for (const m of MODES) {
      const loaded = await DEMO_LOADERS[m.id]();
      expect(loaded).toEqual(DEMO[m.id]);
    }
  });
});
