import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ErrorPage from "@/app/error";
import GlobalError from "@/app/global-error";
import { ErrorShell } from "./ErrorShell";
import { ROUTES } from "./site-data";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("ErrorShell", () => {
  it("renders skip link, header, compact nav, main#contenido, and compact footer landmarks", () => {
    const out = html(
      <ErrorShell>
        <p>Contenido de prueba</p>
      </ErrorShell>,
    );

    expect(out).toContain('href="#contenido"');
    expect(out).toContain("Saltar al contenido");
    expect(out).toContain("<header");
    expect(out).toContain('aria-label="Path, inicio"');
    expect(out).toContain('aria-label="Navegación principal"');
    expect(out).toContain(`href="${ROUTES.industries}"`);
    expect(out).toContain(">Industrias</a>");
    expect(out).toContain(`href="${ROUTES.prep}"`);
    expect(out).toContain(">Preparación</a>");
    expect(out).toContain(`href="${ROUTES.offers}"`);
    expect(out).toContain(">Ofertas</a>");
    expect(out).toContain(`href="${ROUTES.community}"`);
    expect(out).toContain(">Comunidad</a>");
    expect(out).toContain('<main id="contenido" tabindex="-1"');
    expect(out).toContain("Contenido de prueba");
    expect(out).toContain("<footer");
    expect(out).toContain('aria-label="Pie de página"');
    expect(out).toContain(`href="${ROUTES.home}"`);
    expect(out).toContain(">Inicio</a>");
    expect(out).toContain(`href="${ROUTES.privacy}"`);
    expect(out).toContain(`href="${ROUTES.terms}"`);
    expect(out).toContain(`href="${ROUTES.legalNotice}"`);
    expect(out).toContain(`href="${ROUTES.accessibility}"`);
  });

  it("stays stateless and free of interactive shell dependencies", () => {
    const source = fs.readFileSync(
      path.join(process.cwd(), "src/components/ui/ErrorShell.tsx"),
      "utf8",
    );
    for (const forbidden of [
      "Header",
      "BottomBar",
      "Announcement",
      "Toaster",
      "LiveRegionHost",
      "usePathname",
      "ResizeObserver",
      "localStorage",
    ]) {
      expect(source).not.toMatch(new RegExp(`\\b${forbidden}\\b`));
    }
  });
});

describe("error boundaries", () => {
  it("ErrorPage wraps PageHeader and recovery actions inside ErrorShell", () => {
    const out = html(<ErrorPage error={new Error("boom")} reset={() => {}} />);

    expect(out).toContain('href="#contenido"');
    expect(out).toContain('<main id="contenido" tabindex="-1"');
    expect(out).toContain("<footer");
    expect(out).toContain("Esta página no ha podido cargar");
    expect(out).toContain(">Reintentar</button>");
    expect(out).toContain(`href="${ROUTES.home}"`);
    expect(out).toContain(">Ir al inicio</a>");
    expect(out).toContain(`href="${ROUTES.industries}"`);
    expect(out).toContain(`href="${ROUTES.diagnostic}"`);
    expect(out).toContain(">Diagnóstico</a>");
    expect(out).toContain(`href="${ROUTES.tracker}"`);
    expect(out).toContain(">Candidaturas</a>");
  });

  it("GlobalError renders Reintentar and a plain home anchor with WCAG AA colours", () => {
    const out = html(<GlobalError error={new Error("root boom")} reset={() => {}} />);

    expect(out).toContain("<main");
    expect(out).toContain(">Reintentar</button>");
    expect(out).toContain('<a href="/"');
    expect(out).toContain(">Ir al inicio</a>");
    expect(out).toContain("#141a17");
    expect(out).toContain("#eceee8");
  });
});
