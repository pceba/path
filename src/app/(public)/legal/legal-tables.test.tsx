import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CookiesBody } from "../../../../content/legal/cookies";
import { PrivacyBody } from "../../../../content/legal/privacy";

describe("Legal tables accessibility", () => {
  it("renders CookiesBody table inside a focusable scroll region with column and row header scopes", () => {
    const html = renderToStaticMarkup(<CookiesBody />);

    expect(html).toMatch(
      /<div[^>]*tabindex="0"[^>]*role="region"[^>]*aria-label="Cookies y almacenamiento técnico"[^>]*><table[^>]*>/,
    );
    expect(html).not.toMatch(/<table[^>]*tabindex=/);
    expect(html).toContain('<caption class="sr-only">Cookies estrictamente necesarias</caption>');
    expect(html).toContain('<th scope="col">Cookie</th>');
    expect(html).toContain('<th scope="col">Para qué sirve</th>');
    expect(html).toContain('<th scope="col">Cuándo se instala</th>');
    expect(html).toContain('<th scope="col">Duración</th>');
    expect(html).toContain(
      '<th scope="row"><code>sb-...-auth-token</code> (puede dividirse en varias partes)</th>',
    );
  });

  it("renders PrivacyBody table inside a focusable scroll region with scope=col and 8 scope=row headers", () => {
    const html = renderToStaticMarkup(<PrivacyBody />);

    expect(html).toMatch(
      /<div[^>]*tabindex="0"[^>]*role="region"[^>]*aria-label="Actividades de tratamiento de datos"[^>]*><table[^>]*>/,
    );
    expect(html).not.toMatch(/<table[^>]*tabindex=/);
    expect(html).toContain(
      '<caption class="sr-only">Finalidad, base legal y conservación por actividad de tratamiento</caption>',
    );
    expect(html).toContain('<th scope="col">Actividad</th>');
    expect(html).toContain('<th scope="col">Datos tratados</th>');
    expect(html).toContain('<th scope="col">Finalidad y base legal (RGPD)</th>');
    expect(html).toContain('<th scope="col">Conservación</th>');

    const rowHeaders = [
      "Cuenta y acceso",
      "Registro de aceptaciones",
      "Elementos guardados y candidaturas",
      "Avisos de convocatorias por correo",
      "Seguridad y prevención de abusos",
      "Contadores agregados en servidor",
      "Herramientas de IA con tu clave (BYOK)",
      "Comunicaciones con nosotros",
    ];

    for (const label of rowHeaders) {
      expect(html).toContain(`<th scope="row">${label}</th>`);
      expect(html).not.toContain(`<td><strong>${label}</strong></td>`);
    }
  });
});
