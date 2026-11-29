import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/candidaturas" }));

import { BottomBar } from "./BottomBar";
import { Dialog } from "./Dialog";
import { StickyActions } from "./Shell";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("BottomBar", () => {
  const out = html(<BottomBar />);

  it("is a labelled nav with the five destinations in order", () => {
    expect(out).toContain('aria-label="Barra inferior"');
    const labels = [...out.matchAll(/class="[^"]*label[^"]*">([^<]+)</g)].map((m) => m[1]);
    expect(labels).toEqual(["Inicio", "Industrias", "Herramientas", "Candidaturas", "Buscar"]);
  });

  it("marks the current page and opens the tools sheet and the palette from buttons", () => {
    const link = out.match(/<a [^>]*href="\/candidaturas"[^>]*>/)?.[0] ?? "";
    expect(link).toContain('aria-current="page"');
    expect(out).toContain('aria-haspopup="dialog"');
    expect(out).toContain('aria-keyshortcuts="Control+K Meta+K"');
  });

  it("mounts the tools sheet closed with every tool as a link", () => {
    expect(out).toMatch(/<dialog /);
    for (const href of ["/encaje", "/diagnostico", "/practica", "/ofertas", "/calendario"]) {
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
