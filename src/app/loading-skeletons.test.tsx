import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import EncajeLoading from "./(public)/encaje/loading";
import CandidaturasLoading from "./(public)/candidaturas/loading";
import AlertasLoading from "./(public)/alertas/loading";
import CuentaLoading from "./(account)/cuenta/loading";
import AdminLoading from "./(admin)/admin/loading";

const render = (element: React.ReactElement) => renderToStaticMarkup(element);

const ROUTES = [
  {
    name: "/encaje",
    Component: EncajeLoading,
    ariaLabel: "Cargando Tu encaje",
    srText: "Cargando Tu encaje…",
    eyebrow: "Oportunidades",
    title: "Tu encaje",
    lead: "Sube tu CV, revisa lo que detectamos y mira qué ofertas te convienen mirar primero. No necesitas cuenta.",
    hasPublicHeader: true,
  },
  {
    name: "/candidaturas",
    Component: CandidaturasLoading,
    ariaLabel: "Cargando tus candidaturas",
    srText: "Cargando tus candidaturas…",
    eyebrow: "Oportunidades",
    title: "Mis candidaturas",
    lead: "Un tablero sencillo para no perder el hilo de lo que has enviado y lo que toca hacer.",
    hasPublicHeader: true,
  },
  {
    name: "/alertas",
    Component: AlertasLoading,
    ariaLabel: "Cargando alertas de ofertas",
    srText: "Cargando alertas de ofertas…",
    eyebrow: "Oportunidades",
    title: "Alertas de ofertas por email",
    lead: "Un resumen por semana con las ofertas junior nuevas que encajan con lo que buscas. Si esa semana no hay nada nuevo para ti, no te escribimos.",
    hasPublicHeader: true,
  },
  {
    name: "/cuenta",
    Component: CuentaLoading,
    ariaLabel: "Cargando tu cuenta",
    srText: "Cargando tu cuenta…",
    eyebrow: "Mi cuenta",
    title: "Mi cuenta",
    lead: null,
    hasPublicHeader: false,
  },
  {
    name: "/admin",
    Component: AdminLoading,
    ariaLabel: "Cargando panel de administración",
    srText: "Cargando panel de administración…",
    eyebrow: null,
    title: null,
    lead: null,
    hasPublicHeader: false,
  },
] as const;

describe("route loading skeletons", () => {
  for (const route of ROUTES) {
    it(`${route.name} exposes one accessible status region with Spanish sr-only copy and hidden bones`, () => {
      const markup = render(<route.Component />);

      const statusMatches = markup.match(/role="status"/g) ?? [];
      expect(statusMatches).toHaveLength(1);
      expect(markup).toContain(`aria-label="${route.ariaLabel}"`);
      expect(markup).toContain(`<span class="sr-only">${route.srText}</span>`);
      expect(markup).toContain('aria-hidden="true"');

      // Never leak backend implementation terms or auth state before server checks complete.
      expect(markup).not.toMatch(/\b(supabase|mfa|aal2|rls|sql|rpc)\b/i);
    });
  }

  it("public loading skeletons preserve PageHeader eyebrow, title, and lead without decorative SVG", () => {
    for (const route of ROUTES.filter((r) => r.hasPublicHeader)) {
      const markup = render(<route.Component />);
      expect(markup).toContain(`>${route.eyebrow}</p>`);
      expect(markup).toContain(`>${route.title}</h1>`);
      expect(markup).toContain(`>${route.lead}</p>`);
      expect(markup).not.toContain("<svg");
    }
  });

  it("/cuenta loading skeleton renders neutral PageHeader without greeting or email", () => {
    const markup = render(<CuentaLoading />);
    expect(markup).toContain(">Mi cuenta</p>");
    expect(markup).toContain(">Mi cuenta</h1>");
    expect(markup).not.toContain("Sesión iniciada");
    expect(markup).not.toContain("Hola");
  });

  it("/admin loading skeleton renders inside AdminLayout without duplicating header or nav", () => {
    const markup = render(<AdminLoading />);
    expect(markup).not.toContain("<header");
    expect(markup).not.toContain("<nav");
    expect(markup).not.toContain("Administración interna");
  });
});
