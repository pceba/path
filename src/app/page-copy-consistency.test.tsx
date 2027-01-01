import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PrivacyBody } from "../../content/legal/privacy";
import EntrarPage from "./(account)/entrar/page";
import ContribuirPage from "./(public)/contribuir/page";
import EmpezarPage from "./(public)/empezar/page";
import PrivacidadPage from "./(public)/legal/privacidad/page";
import { LEGAL_DATES, LEGAL_VERSIONS } from "./(public)/legal/versions";

vi.mock("./(account)/entrar/actions", () => ({
  requestMagicLink: vi.fn(),
}));

describe("Public and account page copy consistency", () => {
  it("lists only live /comunidad destinations on /empezar", () => {
    const html = renderToStaticMarkup(<EmpezarPage />);

    expect(html).not.toContain("Preguntas de otros estudiantes");
    expect(html).not.toContain("práctica en pareja (18+)");
    expect(html).toContain("Asociaciones y comunidades");
    expect(html).toContain("Reto Path");
    expect(html).toContain("contribuir");
  });

  it("distinguishes editorial independence from labeled sponsored placements on /contribuir", async () => {
    const element = await ContribuirPage({});
    const html = renderToStaticMarkup(element);

    expect(html).not.toContain("No publicamos rankings pagados ni contenido patrocinado.");
    expect(html).toContain("rankings pagados");
    expect(html).toContain("guías editoriales pagadas");
    expect(html).toContain("Patrocinado");
    expect(html).toContain("política de patrocinio");
  });

  it("discloses cookieless Vercel Web Analytics in /legal/privacidad and records the updated version", () => {
    const bodyHtml = renderToStaticMarkup(<PrivacyBody />);
    const pageHtml = renderToStaticMarkup(<PrivacidadPage />);

    expect(bodyHtml).not.toContain("no cargamos scripts de analítica");
    expect(bodyHtml).toContain("no instalamos cookies y no cargamos scripts de publicidad");
    expect(bodyHtml).toContain("Vercel Web Analytics");
    expect(bodyHtml).toContain("analítica sin cookies");
    expect(pageHtml).toContain(LEGAL_VERSIONS.privacy);
    expect(pageHtml).toContain(LEGAL_DATES.privacy);
  });

  it("clarifies on /entrar that BYOK AI tools work without an account", async () => {
    const element = await EntrarPage({ searchParams: Promise.resolve({}) });
    const html = renderToStaticMarkup(element);

    expect(html).not.toContain("y practicar con tu propia clave de IA");
    expect(html).toContain("herramientas de IA con tu propia clave funcionan sin cuenta");
    expect(html).toContain("sincronizar tu progreso guardado");
    expect(html).toContain("alertas de ofertas por correo");
  });
});
