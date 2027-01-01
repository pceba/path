import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Firm } from "@/components/postings/Firm";
import { SaveButton } from "@/components/postings/SaveButton";
import type { CompanyRef } from "@/lib/companies/match";
import type { Posting } from "@/lib/postings/types";
import { Encaje, formatRankSummary } from "./Encaje";

const SAMPLE_COMPANY: CompanyRef = {
  slug: "mckinsey",
  name: "McKinsey & Company",
  logo: "/company-logos/mckinsey.svg",
  keys: ["mckinsey and company", "mckinsey"],
};

const SAMPLE_POSTING: Posting = {
  id: "p-1",
  first_seen_at: "2026-11-01T00:00:00Z",
  source: "greenhouse",
  external_id: "1",
  source_url: "https://boards.example/1",
  company: "McKinsey & Company",
  title: "Business Analyst",
  location: "Madrid, España",
  city: "Madrid",
  remote: false,
  level: "analyst",
  industry: "consulting",
  posted_at: "2026-11-01",
};

describe("Firm", () => {
  it("links to /empresas/[slug] when matched and renders plain text otherwise", () => {
    const linked = renderToStaticMarkup(
      <Firm name="McKinsey & Company" company={SAMPLE_COMPANY} />,
    );
    expect(linked).toContain('href="/empresas/mckinsey"');
    expect(linked).toContain("McKinsey &amp; Company");

    const plain = renderToStaticMarkup(<Firm name="Empresa Desconocida" />);
    expect(plain).not.toContain("<a");
    expect(plain).toContain("Empresa Desconocida");
  });
});

describe("SaveButton", () => {
  it("renders Guardar oferta and Guardada with distinct sr-only context labels", () => {
    const unsaved = renderToStaticMarkup(
      <SaveButton posting={SAMPLE_POSTING} saved={false} busy={false} onToggle={vi.fn()} />,
    );
    expect(unsaved).toContain("Guardar");
    expect(unsaved).toContain(" oferta");
    expect(unsaved).toContain("(Business Analyst, McKinsey &amp; Company)");

    const saved = renderToStaticMarkup(
      <SaveButton posting={SAMPLE_POSTING} saved busy={false} onToggle={vi.fn()} />,
    );
    expect(saved).toContain("Guardada");
    expect(saved).toContain("Quitar de guardadas");
    expect(saved).toContain("(Business Analyst, McKinsey &amp; Company)");
  });
});

describe("formatRankSummary", () => {
  it("reports zero matches with and without pagination", () => {
    expect(formatRankSummary(6, 6, 0)).toBe(
      "Ninguna oferta coincide claramente con tu perfil todavía. Añade sectores, puestos, habilidades o ciudades y el orden se afina.",
    );
    expect(formatRankSummary(20, 45, 0)).toBe(
      "Ninguna oferta coincide claramente con tu perfil todavía. Mostrando 20 de 45 ofertas; añade sectores, puestos, habilidades o ciudades y el orden se afina.",
    );
  });

  it("reports visible, total, and matched counts accurately in Spanish tú voice", () => {
    expect(formatRankSummary(20, 45, 12)).toBe(
      "Mostrando 20 de 45 ofertas (12 coinciden claramente con tu perfil; las demás van después, sin motivo que mostrar).",
    );
    expect(formatRankSummary(45, 45, 1)).toBe(
      "Mostrando las 45 ofertas (1 coincide claramente con tu perfil; las demás van después, sin motivo que mostrar).",
    );
    expect(formatRankSummary(6, 6, 6)).toBe(
      "Mostrando las 6 ofertas (todas coinciden claramente con tu perfil).",
    );
    expect(formatRankSummary(1, 1, 1)).toBe(
      "Mostrando 1 oferta (coincide claramente con tu perfil).",
    );
  });
});

describe("Encaje", () => {
  it("renders without requiring savedRefs or companies props", () => {
    const html = renderToStaticMarkup(<Encaje postings={[SAMPLE_POSTING]} />);
    expect(html).toContain("Ofertas, ordenadas para ti");
    expect(html).toContain("Tu perfil se guarda solo en este navegador.");
  });
});
