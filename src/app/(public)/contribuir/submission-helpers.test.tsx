import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SUBMISSION_KINDS, VALID_INDUSTRY_SLUGS } from "@/lib/admin/types";
import { SubmissionForm } from "./SubmissionForm";
import {
  DEFAULT_SUBMISSION_KIND,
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

describe("SubmissionForm SSR markup", () => {
  it("renders all five submission kinds, all valid industries, the honeypot, and pre-selects initialKind", () => {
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
