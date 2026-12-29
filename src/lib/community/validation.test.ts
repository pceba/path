import { describe, expect, it } from "vitest";
import {
  validateAnswerInput,
  validateDebriefInput,
  validateModerationDecision,
  validatePracticeProfileInput,
  validatePracticeRequestInput,
  validateQuestionInput,
  validateReportInput,
} from "./validation";

describe("validateQuestionInput", () => {
  it("accepts a valid community question", () => {
    const res = validateQuestionInput({
      industrySlug: "consultoria",
      title: "¿Cómo preparar el caso escrito?",
      body: "Busco consejos sobre tiempos y estructura para el caso escrito en España.",
    });
    expect(res.ok).toBe(true);
  });

  it("rejects short title and invalid industry", () => {
    const res = validateQuestionInput({
      industrySlug: "desconocida",
      title: "Hola",
      body: "Corto",
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.fieldErrors?.industrySlug).toBeTruthy();
      expect(res.fieldErrors?.title).toBeTruthy();
      expect(res.fieldErrors?.body).toBeTruthy();
    }
  });
});

describe("validateReportInput", () => {
  it("accepts a valid DSA notice-and-action report", () => {
    const res = validateReportInput({
      targetType: "question",
      targetId: "00000000-0000-4000-8000-000000000001",
      category: "spam",
      details: "Enlace promocional repetido sin relación con la industria.",
    });
    expect(res.ok).toBe(true);
  });

  it("rejects invalid UUID and category", () => {
    const res = validateReportInput({
      targetType: "question",
      targetId: "bad-id",
      category: "nope",
      details: "corto",
    });
    expect(res.ok).toBe(false);
  });
});

describe("validateDebriefInput", () => {
  it("accepts a valid interview debrief", () => {
    const res = validateDebriefInput({
      firmSlug: "McKinsey",
      industrySlug: "consultoria",
      roleLevel: "practicas",
      processYear: 2026,
      roundsCount: 3,
      difficulty: 4,
      summary: "Test online inicial, primera ronda con dos casos y ronda final con socios.",
    });
    expect(res).toEqual({
      ok: true,
      value: {
        firmSlug: "mckinsey",
        industrySlug: "consultoria",
        roleLevel: "practicas",
        processYear: 2026,
        roundsCount: 3,
        difficulty: 4,
        summary: "Test online inicial, primera ronda con dos casos y ronda final con socios.",
      },
    });
  });

  it("rejects out-of-range rounds and difficulty", () => {
    const res = validateDebriefInput({
      firmSlug: "bad slug!",
      industrySlug: "consultoria",
      roleLevel: "director",
      processYear: 2010,
      roundsCount: 99,
      difficulty: 7,
      summary: "Muy corto",
    });
    expect(res.ok).toBe(false);
  });
});

describe("validateAnswerInput", () => {
  it("accepts a valid answer and rejects short ones", () => {
    expect(validateAnswerInput({ body: "Practica con temporizador y estructura clara." }).ok).toBe(
      true,
    );
    expect(validateAnswerInput({ body: "Corto" }).ok).toBe(false);
  });
});

describe("validatePracticeProfileInput & validatePracticeRequestInput", () => {
  it("deduplicates slots and validates peer practice profile", () => {
    const res = validatePracticeProfileInput({
      industrySlug: "consultoria",
      practiceKind: "caso",
      availabilitySlots: ["mar-tarde", "jue-tarde", "mar-tarde"],
      bio: "Preparando entrevistas de otoño.",
    });
    expect(res).toEqual({
      ok: true,
      value: {
        industrySlug: "consultoria",
        practiceKind: "caso",
        availabilitySlots: ["mar-tarde", "jue-tarde"],
        bio: "Preparando entrevistas de otoño.",
        active: true,
      },
    });
  });

  it("validates peer practice request payload", () => {
    expect(
      validatePracticeRequestInput({
        toUserId: "00000000-0000-4000-8000-000000000001",
        message: "¿Practicamos un caso de rentabilidad el martes?",
      }).ok,
    ).toBe(true);
    expect(validatePracticeRequestInput({ toUserId: "bad", message: "ok" }).ok).toBe(false);
  });
});

describe("validateModerationDecision", () => {
  it("requires a DSA statement of reasons of at least 10 characters", () => {
    expect(
      validateModerationDecision({
        reportId: "00000000-0000-4000-8000-000000000001",
        targetType: "question",
        targetId: "00000000-0000-4000-8000-000000000002",
        action: "hide",
        reasonCode: "spam",
        statementOfReasons: "corto",
      }).ok,
    ).toBe(false);

    const okRes = validateModerationDecision({
      reportId: "00000000-0000-4000-8000-000000000001",
      targetType: "question",
      targetId: "00000000-0000-4000-8000-000000000002",
      action: "dismiss",
      reasonCode: "other",
      statementOfReasons: "Revisado manualmente: cumple las normas editoriales de comunidad.",
    });
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.value.reportStatus).toBe("dismissed");
    }
  });
});
