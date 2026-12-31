import { describe, expect, it } from "vitest";
import {
  isValidFlagKey,
  isValidUuid,
  validateFlagUpdate,
  validateSubmissionInput,
  validateSubmissionReview,
} from "./validation";

describe("validateSubmissionInput", () => {
  it("accepts a valid club submission and trims fields", () => {
    const res = validateSubmissionInput({
      kind: "asociacion",
      title: "  Club de Consultoría UC3M  ",
      details: "  Asociación estudiantil con sesiones semanales de casos. ",
      organization: " UC3M ",
      industrySlug: "consultoria",
      url: "https://example.test/club",
      contactEmail: "  Club@Example.Test ",
    });
    expect(res).toEqual({
      ok: true,
      value: {
        kind: "asociacion",
        title: "Club de Consultoría UC3M",
        details: "Asociación estudiantil con sesiones semanales de casos.",
        organization: "UC3M",
        industrySlug: "consultoria",
        url: "https://example.test/club",
        contactEmail: "club@example.test",
      },
    });
  });

  it("rejects non-HTTPS URLs and short details", () => {
    const res = validateSubmissionInput({
      kind: "evento",
      title: "Taller",
      details: "Corto",
      url: "http://insecure.example.test",
      contactEmail: "not-an-email",
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.fieldErrors?.details).toBeTruthy();
      expect(res.fieldErrors?.url).toBeTruthy();
      expect(res.fieldErrors?.contactEmail).toBeTruthy();
    }
  });

  it("rejects unknown kinds and unknown industries", () => {
    const res = validateSubmissionInput({
      kind: "spam",
      title: "Título válido",
      details: "Detalles suficientemente largos para pasar la validación.",
      industrySlug: "criptomonedas",
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.fieldErrors?.kind).toBeTruthy();
      expect(res.fieldErrors?.industrySlug).toBeTruthy();
    }
  });
});

describe("validateSubmissionReview", () => {
  it("requires a reason when rejecting a submission", () => {
    const missing = validateSubmissionReview({ status: "rejected", reviewNote: "" });
    expect(missing.ok).toBe(false);

    const omitted = validateSubmissionReview({ status: "rejected" });
    expect(omitted.ok).toBe(false);

    const valid = validateSubmissionReview({
      status: "rejected",
      reviewNote: "Enlace roto o duplicado.",
    });
    expect(valid).toEqual({
      ok: true,
      value: { status: "rejected", reviewNote: "Enlace roto o duplicado." },
    });
  });

  it("omits reviewNote when not provided so existing stored notes are preserved", () => {
    const res = validateSubmissionReview({ status: "approved" });
    expect(res).toEqual({
      ok: true,
      value: { status: "approved" },
    });
    if (res.ok) {
      expect("reviewNote" in res.value).toBe(false);
    }
  });

  it("clears reviewNote to null when an explicit empty string is provided on non-rejected statuses", () => {
    const approved = validateSubmissionReview({ status: "approved", reviewNote: "   " });
    expect(approved).toEqual({
      ok: true,
      value: { status: "approved", reviewNote: null },
    });

    const archived = validateSubmissionReview({ status: "archived", review_note: "" });
    expect(archived).toEqual({
      ok: true,
      value: { status: "archived", reviewNote: null },
    });
  });

  it("trims and preserves non-empty reviewNote values", () => {
    const res = validateSubmissionReview({
      status: "archived",
      reviewNote: "  Verificado con la asociación.  ",
    });
    expect(res).toEqual({
      ok: true,
      value: { status: "archived", reviewNote: "Verificado con la asociación." },
    });
  });
});

describe("validateFlagUpdate", () => {
  it("validates boolean enabled, environments, and note length", () => {
    expect(validateFlagUpdate({ enabled: "true" }).ok).toBe(false);
    expect(validateFlagUpdate({ enabled: true, environments: ["staging"] }).ok).toBe(false);
    expect(
      validateFlagUpdate({
        enabled: true,
        environments: ["preview", "production", "preview"],
        note: "Piloto",
      }),
    ).toEqual({
      ok: true,
      value: { enabled: true, environments: ["preview", "production"], note: "Piloto" },
    });
  });
});

describe("identifier helpers", () => {
  it("checks UUIDs and flag keys", () => {
    expect(isValidUuid("00000000-0000-4000-8000-000000000001")).toBe(true);
    expect(isValidUuid("not-a-uuid")).toBe(false);
    expect(isValidFlagKey("community_questions")).toBe(true);
    expect(isValidFlagKey("Bad-Key")).toBe(false);
  });
});
