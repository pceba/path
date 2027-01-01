import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SUBMISSION_KINDS, VALID_INDUSTRY_SLUGS } from "@/lib/admin/types";
import { SubmissionForm } from "./SubmissionForm";
import {
  DEFAULT_SUBMISSION_KIND,
  getLengthCounterState,
  parseSubmissionResponse,
  resolveSubmissionKind,
} from "./submission-helpers";

describe("resolveSubmissionKind", () => {
  it("accepts every valid SUBMISSION_KINDS value (case- and whitespace-insensitive)", () => {
    for (const kind of SUBMISSION_KINDS) {
      expect(resolveSubmissionKind(kind)).toBe(kind);
      expect(resolveSubmissionKind(`  ${kind.toUpperCase()}  `)).toBe(kind);
    }
  });

  it("uses the first value when given an array and falls back to correccion for unknown input", () => {
    expect(resolveSubmissionKind(["asociacion", "evento"])).toBe("asociacion");
    expect(resolveSubmissionKind(undefined)).toBe(DEFAULT_SUBMISSION_KIND);
    expect(resolveSubmissionKind("")).toBe(DEFAULT_SUBMISSION_KIND);
    expect(resolveSubmissionKind("desconocido")).toBe(DEFAULT_SUBMISSION_KIND);
  });
});

describe("parseSubmissionResponse", () => {
  it("handles 201 and 202 as Spanish confirmation outcomes", () => {
    const created = parseSubmissionResponse(201, { ok: true, id: "sub-123" });
    expect(created.ok).toBe(true);
    if (created.ok) {
      expect(created.id).toBe("sub-123");
      expect(created.message).toMatch(/recibido/i);
    }

    const honeypot = parseSubmissionResponse(202, { ok: true, id: null });
    expect(honeypot.ok).toBe(true);
    if (honeypot.ok) expect(honeypot.id).toBeNull();
  });

  it("extracts per-field fieldErrors on 400", () => {
    const bad = parseSubmissionResponse(400, {
      ok: false,
      error: "Revisa los campos marcados antes de enviar.",
      fieldErrors: {
        title: "El título debe tener entre 3 y 160 caracteres.",
        url: "La URL debe empezar por https:// y tener menos de 500 caracteres.",
        ignored: "Should not leak unknown fields",
      },
    });
    expect(bad).toEqual({
      ok: false,
      error: "Revisa los campos marcados antes de enviar.",
      fieldErrors: {
        title: "El título debe tener entre 3 y 160 caracteres.",
        url: "La URL debe empezar por https:// y tener menos de 500 caracteres.",
      },
    });
  });

  it("returns localized Spanish errors for 429, 500, and 503", () => {
    const rateLimited = parseSubmissionResponse(429, {
      ok: false,
      error: "Hemos recibido demasiados envíos en la última hora. Inténtalo más tarde.",
    });
    expect(rateLimited.ok).toBe(false);
    if (!rateLimited.ok) expect(rateLimited.error).toMatch(/demasiados envíos/i);

    const unavailable = parseSubmissionResponse(503, {
      ok: false,
      error: "La bandeja de envíos no está disponible en este entorno.",
    });
    expect(unavailable.ok).toBe(false);
    if (!unavailable.ok) expect(unavailable.error).toMatch(/no está disponible/i);

    const serverErr = parseSubmissionResponse(500, null);
    expect(serverErr.ok).toBe(false);
    if (!serverErr.ok) expect(serverErr.error).toMatch(/No pudimos registrar/i);
  });
});

describe("getLengthCounterState", () => {
  it("tracks trimmed length and stays neutral before interaction or within safe bounds", () => {
    const initial = getLengthCounterState("  ", {
      min: 3,
      max: 160,
      touched: false,
      minWarning: "Añade al menos 3 caracteres.",
    });
    expect(initial).toEqual({
      trimmedLength: 0,
      max: 160,
      tone: "neutral",
      statusMessage: "",
    });

    const valid = getLengthCounterState("  Hola mundo  ", {
      min: 3,
      max: 160,
      touched: true,
      minWarning: "Añade al menos 3 caracteres.",
    });
    expect(valid).toEqual({
      trimmedLength: 10,
      max: 160,
      tone: "neutral",
      statusMessage: "",
    });
  });

  it("warns politely when below minimum after interaction or approaching/at max limit", () => {
    const tooShort = getLengthCounterState("AB", {
      min: 3,
      max: 160,
      touched: true,
      minWarning: "Añade al menos 3 caracteres.",
    });
    expect(tooShort.tone).toBe("warn");
    expect(tooShort.statusMessage).toBe("Añade al menos 3 caracteres.");

    const approaching = getLengthCounterState("a".repeat(145), {
      min: 3,
      max: 160,
      touched: true,
      minWarning: "Añade al menos 3 caracteres.",
    });
    expect(approaching.tone).toBe("warn");
    expect(approaching.statusMessage).toContain("acercando al límite de 160");

    const atLimit = getLengthCounterState("a".repeat(160), {
      min: 3,
      max: 160,
      touched: true,
      minWarning: "Añade al menos 3 caracteres.",
    });
    expect(atLimit.tone).toBe("warn");
    expect(atLimit.statusMessage).toContain("alcanzado el límite de 160");
  });
});

describe("SubmissionForm SSR markup", () => {
  it("renders all five submission kinds, all valid industries, the honeypot, natural Spanish hints, and live counters", () => {
    const html = renderToStaticMarkup(<SubmissionForm initialKind="asociacion" />);
    for (const kind of SUBMISSION_KINDS) {
      expect(html).toContain(`value="${kind}"`);
    }
    expect(html).toMatch(/<option value="asociacion" selected=""/);
    for (const slug of VALID_INDUSTRY_SLUGS) {
      expect(html).toContain(`value="${slug}"`);
    }
    expect(html).toContain('name="website"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain("Resume tu propuesta en una frase clara.");
    expect(html).toContain("Indica qué cambiar, qué club registras o qué fuente respalda el dato.");
    expect(html).not.toContain("Entre 3 y 160 caracteres.");
    expect(html).not.toContain("Entre 10 y 2000 caracteres.");
    expect(html).toContain('id="sub-title-counter"');
    expect(html).toContain("0 / 160");
    expect(html).toContain('id="sub-details-counter"');
    expect(html).toContain("0 / 2000");
    expect(html).toContain('aria-describedby="sub-title-counter sub-title-hint"');
    expect(html).toContain('aria-describedby="sub-details-counter sub-details-hint"');
  });

  it("links /legal/privacidad outside <label> and renders no panel <h2>", () => {
    const html = renderToStaticMarkup(<SubmissionForm initialKind="correccion" />);
    expect(html).toContain('href="/legal/privacidad"');
    expect(html).toMatch(/id="sub-email-hint"[^>]*>[\s\S]*href="\/legal\/privacidad"/);
    expect(html).not.toMatch(/<label\b[^>]*>[\s\S]*href="\/legal\/privacidad"[\s\S]*<\/label>/);
    expect(html).not.toContain("<h2");
  });

  it("sets standard autocomplete tokens on personal inputs without marking non-personal source URLs", () => {
    const html = renderToStaticMarkup(<SubmissionForm initialKind="correccion" />);
    const inputById = (id: string) => {
      const match = html.match(new RegExp(`<input\\b[^>]*\\bid="${id}"[^>]*>`));
      expect(match, `expected input#${id} in rendered markup`).not.toBeNull();
      return match![0];
    };

    expect(inputById("sub-organization")).toMatch(/\bautocomplete="organization"/i);
    expect(inputById("sub-email")).toMatch(/\bautocomplete="email"/i);
    expect(inputById("sub-website")).toMatch(/\bautocomplete="off"/i);
    expect(inputById("sub-url")).not.toMatch(/\bautocomplete=/i);
  });
});
