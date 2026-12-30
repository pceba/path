import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/ofertas" }));

import { BottomBar } from "./BottomBar";
import { Dialog } from "./Dialog";
import { StickyActions } from "./StickyActions";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("BottomBar", () => {
  const out = html(<BottomBar />);

  it("is a labelled nav with the four pillars and Buscar, in order", () => {
    expect(out).toContain('aria-label="Barra inferior"');
    const bar = out.slice(out.indexOf("<nav"), out.indexOf("</nav>"));
    const labels = [...bar.matchAll(/class="[^"]*label[^"]*">([^<]+)</g)].map((m) => m[1]);
    expect(labels).toEqual(["Industrias", "Preparación", "Oportunidades", "Comunidad", "Buscar"]);
  });

  it("opens a sheet per pillar and the palette from buttons", () => {
    expect(out).toContain('aria-haspopup="dialog"');
    expect(out).toContain('aria-keyshortcuts="Control+K Meta+K"');
    expect(out).not.toContain("Herramientas");
  });

  it("mounts the sheet closed with the first pillar's links", () => {
    expect(out).toMatch(/<dialog /);
    for (const href of ["/industrias", "/industrias/consultoria", "/diagnostico"]) {
      expect(out).toContain(`href="${href}"`);
    }
  });
});

describe("StickyActions", () => {
  it("is a named group around the page's main action", () => {
    const out = html(
      <StickyActions label="Añadir candidatura">
        <button>Añadir</button>
      </StickyActions>,
    );
    expect(out).toContain('role="group"');
    expect(out).toContain('aria-label="Añadir candidatura"');
    expect(out).toContain("<button>Añadir</button>");
  });
});

describe("Dialog", () => {
  it("shares the sheet surface and keeps the top placement for the palette", () => {
    const centre = html(
      <Dialog open={false} onClose={() => {}} title="Comparar">
        <p>x</p>
      </Dialog>,
    );
    const top = html(
      <Dialog open={false} onClose={() => {}} title="Buscar" placement="top" hideTitle>
        <p>x</p>
      </Dialog>,
    );
    expect(centre).toContain('data-placement="center"');
    expect(top).toContain('data-placement="top"');
    expect(centre).toContain('aria-label="Cerrar"');
    expect(top).not.toContain('aria-label="Cerrar"');
  });
});
