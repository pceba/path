import { describe, expect, it } from "vitest";
import { INDUSTRIES } from "../../../content/catalog";
import { LEGAL_VERSIONS } from "@/app/(public)/legal/versions";
import { isNewsletterEnabled, isValidUuid, validateNewsletterInput } from "./validation";

describe("isNewsletterEnabled", () => {
  it("defaults to false when unset or any value other than 'true'", () => {
    expect(isNewsletterEnabled({})).toBe(false);
    expect(isNewsletterEnabled({ NEXT_PUBLIC_NEWSLETTER_ENABLED: "" })).toBe(false);
    expect(isNewsletterEnabled({ NEXT_PUBLIC_NEWSLETTER_ENABLED: "false" })).toBe(false);
    expect(isNewsletterEnabled({ NEXT_PUBLIC_NEWSLETTER_ENABLED: "1" })).toBe(false);
    expect(isNewsletterEnabled({ NEXT_PUBLIC_NEWSLETTER_ENABLED: "TRUE" })).toBe(false);
  });

  it("returns true only when NEXT_PUBLIC_NEWSLETTER_ENABLED is 'true'", () => {
    expect(isNewsletterEnabled({ NEXT_PUBLIC_NEWSLETTER_ENABLED: "true" })).toBe(true);
  });
});

describe("isValidUuid", () => {
  it("accepts standard UUID strings", () => {
    expect(isValidUuid("00000000-0000-4000-8000-000000000000")).toBe(true);
    expect(isValidUuid("A1B2C3D4-E5F6-4789-8ABC-DEF012345678")).toBe(true);
  });

  it("rejects empty, malformed, or non-string values", () => {
    expect(isValidUuid("")).toBe(false);
    expect(isValidUuid("bogus")).toBe(false);
    expect(isValidUuid("00000000-0000-4000-8000-00000000000")).toBe(false);
    expect(isValidUuid(null)).toBe(false);
    expect(isValidUuid(undefined)).toBe(false);
  });
});

describe("validateNewsletterInput", () => {
  it("accepts valid input, trims/lowercases email, deduplicates industries, and attaches consentVersion", () => {
    const result = validateNewsletterInput({
      email: "  Estudiante@Ejemplo.ES ",
      industries: ["consultoria", "consultoria", "big-law"],
      acceptedPrivacy: true,
    });

    expect(result).toEqual({
      ok: true,
      data: {
        email: "estudiante@ejemplo.es",
        industries: ["consultoria", "big-law"],
        consentVersion: LEGAL_VERSIONS.privacy,
      },
    });
  });

  it("accepts every industry slug from content/catalog.ts", () => {
    const result = validateNewsletterInput({
      email: "persona@ejemplo.es",
      industries: INDUSTRIES.map((i) => i.slug),
      acceptedPrivacy: true,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.industries).toHaveLength(INDUSTRIES.length);
    }
  });

  it("rejects empty or invalid email addresses", () => {
    const empty = validateNewsletterInput({
      email: "   ",
      industries: ["consultoria"],
      acceptedPrivacy: true,
    });
    expect(empty).toEqual({
      ok: false,
      error: "Introduce tu correo electrónico.",
      fieldErrors: { email: "Introduce tu correo electrónico." },
    });

    const malformed = validateNewsletterInput({
      email: "no-es-un-correo",
      industries: ["consultoria"],
      acceptedPrivacy: true,
    });
    expect(malformed).toEqual({
      ok: false,
      error: "Ese correo electrónico no parece válido.",
      fieldErrors: { email: "Ese correo electrónico no parece válido." },
    });

    const tooLong = validateNewsletterInput({
      email: `${"a".repeat(246)}@ejemplo.es`,
      industries: ["consultoria"],
      acceptedPrivacy: true,
    });
    expect(tooLong.ok).toBe(false);
    if (!tooLong.ok) {
      expect(tooLong.fieldErrors.email).toBe("Ese correo electrónico no parece válido.");
    }
  });

  it("rejects empty, non-array, or unknown industries", () => {
    const empty = validateNewsletterInput({
      email: "persona@ejemplo.es",
      industries: [],
      acceptedPrivacy: true,
    });
    expect(empty).toEqual({
      ok: false,
      error: "Elige al menos una industria.",
      fieldErrors: { industries: "Elige al menos una industria." },
    });

    const unknown = validateNewsletterInput({
      email: "persona@ejemplo.es",
      industries: ["consultoria", "otra-cosa"],
      acceptedPrivacy: true,
    });
    expect(unknown).toEqual({
      ok: false,
      error: "Elige solo industrias de la lista.",
      fieldErrors: { industries: "Elige solo industrias de la lista." },
    });

    const notArray = validateNewsletterInput({
      email: "persona@ejemplo.es",
      industries: "consultoria",
      acceptedPrivacy: true,
    });
    expect(notArray.ok).toBe(false);
    if (!notArray.ok) {
      expect(notArray.fieldErrors.industries).toBe("Elige al menos una industria.");
    }
  });

  it("requires explicit privacy policy acceptance", () => {
    const unchecked = validateNewsletterInput({
      email: "persona@ejemplo.es",
      industries: ["data-science"],
      acceptedPrivacy: false,
    });
    expect(unchecked).toEqual({
      ok: false,
      error: "Necesitas aceptar la política de privacidad.",
      fieldErrors: { acceptedPrivacy: "Necesitas aceptar la política de privacidad." },
    });
  });

  it("returns a combined summary error when multiple fields fail", () => {
    const multi = validateNewsletterInput({
      email: "",
      industries: [],
      acceptedPrivacy: false,
    });
    expect(multi.ok).toBe(false);
    if (!multi.ok) {
      expect(multi.error).toBe("Revisa los campos marcados antes de continuar.");
      expect(Object.keys(multi.fieldErrors).sort()).toEqual([
        "acceptedPrivacy",
        "email",
        "industries",
      ]);
    }
  });
});
