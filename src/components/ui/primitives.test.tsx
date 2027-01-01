import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Card } from "./Card";
import { Chip } from "./Chip";
import { EmptyState } from "./EmptyState";
import { FilterBar, FilterGroup } from "./FilterBar";
import { PageHeader } from "./PageHeader";
import { Progress } from "./Progress";
import { Segmented } from "./Segmented";
import { Sheet } from "./Sheet";
import { Skeleton } from "./Skeleton";
import { StatBar } from "./StatBar";
import { Tag } from "./Tag";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("PageHeader", () => {
  it("renders one h1 with eyebrow, lead and actions", () => {
    const out = html(
      <PageHeader
        eyebrow="Herramienta"
        title="Mis candidaturas"
        lead="Un tablero."
        actions={<a href="/x">Ir</a>}
      />,
    );
    expect(out.match(/<h1/g)).toHaveLength(1);
    expect(out).toContain("Herramienta");
    expect(out).toContain("Un tablero.");
    expect(out).toContain('href="/x"');
  });
  it("omits empty slots", () => {
    const out = html(<PageHeader title="A" />);
    expect(out).not.toContain("<p");
    expect(out).not.toContain("<nav");
  });
  it("shows the parent pages instead of the section, never both", () => {
    const out = html(
      <PageHeader title="A" trail={[{ href: "/b", label: "B" }]} eyebrow="Sección" />,
    );
    expect(out).toContain('href="/b"');
    expect(out).not.toContain("Sección");
  });
  it("passes the title id for aria-labelledby", () => {
    expect(html(<PageHeader title="A" titleId="t" />)).toContain('id="t"');
  });
});

describe("Chip", () => {
  it("is a toggle button with aria-pressed", () => {
    const out = html(<Chip pressed>Todas</Chip>);
    expect(out).toContain('aria-pressed="true"');
    expect(out).toContain('type="button"');
  });
  it("is a link with aria-current when it has an href", () => {
    const out = html(
      <Chip href="/recursos?tipo=a" pressed>
        A
      </Chip>,
    );
    expect(out).toContain('href="/recursos?tipo=a"');
    expect(out).toContain('aria-current="true"');
    expect(out).not.toContain("aria-pressed");
  });
  it("shows an optional count", () => {
    expect(html(<Chip count={3}>Guardados</Chip>)).toContain(">3<");
  });
});

describe("FilterBar", () => {
  it("collapses the groups behind a labelled disclosure button", () => {
    const out = html(
      <FilterBar search={<input aria-label="Buscar" />} activeCount={2}>
        <FilterGroup label="Industria">
          <Chip>Consultoría</Chip>
        </FilterGroup>
      </FilterBar>,
    );
    expect(out).toContain('aria-expanded="false"');
    expect(out).toContain('aria-haspopup="dialog"');
    expect(out).toContain('role="group"');
    expect(out).toContain(">2<");
  });
  it("renders without a disclosure when there are no groups", () => {
    expect(html(<FilterBar search={<input aria-label="Buscar" />} />)).not.toContain(
      "aria-expanded",
    );
  });
  it("shows the reset control only when filters are active and supports button or link", () => {
    const inactive = html(
      <FilterBar search={<input aria-label="Buscar" />} activeCount={0} onReset={() => {}} />,
    );
    expect(inactive).not.toContain("Quitar filtros");

    const asButton = html(
      <FilterBar search={<input aria-label="Buscar" />} activeCount={1} onReset={() => {}} />,
    );
    expect(asButton).toContain("<button");
    expect(asButton).toContain("Quitar filtros");

    const asLink = html(
      <FilterBar
        search={<input aria-label="Buscar" />}
        activeCount={2}
        resetHref="/recursos"
        resetLabel="Limpiar"
      />,
    );
    expect(asLink).toContain('href="/recursos"');
    expect(asLink).toContain("Limpiar");
  });
});

describe("Tag", () => {
  it("keeps the default look and adds tones and variants", () => {
    expect(html(<Tag>A</Tag>)).toContain("tag");
    expect(html(<Tag tone="danger">A</Tag>)).not.toBe(html(<Tag>A</Tag>));
    expect(html(<Tag tone="support">A</Tag>)).not.toBe(html(<Tag>A</Tag>));
    expect(html(<Tag tone="support">A</Tag>)).toContain("support");
    expect(html(<Tag variant="mono">A</Tag>)).not.toBe(html(<Tag>A</Tag>));
    expect(html(<Tag wrap>Palabra larga</Tag>)).not.toBe(html(<Tag>Palabra larga</Tag>));
    expect(html(<Tag wrap>Palabra larga</Tag>)).toContain("wrap");
    expect(
      html(
        <Tag tone="accent" variant="solid">
          Nueva
        </Tag>,
      ),
    ).toContain("Nueva");
  });
});

describe("Card variants", () => {
  it("renders value, icon, action and meta slots", () => {
    const out = html(
      <Card
        variant="resource"
        title="T"
        eyebrow="Guía"
        action={<button type="button">Guardar</button>}
        meta="Revisado"
      >
        nota
      </Card>,
    );
    expect(out).toContain("Guardar");
    expect(out).toContain("Revisado");
    expect(html(<Card variant="stat" title="Guías" value="12" />)).toContain(">12<");
  });
  it("stays one link for the whole card", () => {
    expect(html(<Card variant="link" title="A" href="/a" />).match(/<a /g)).toHaveLength(1);
  });
});

describe("EmptyState", () => {
  it("has a title, text and an action", () => {
    const out = html(
      <EmptyState title="Sin ofertas" action={<a href="/x">Ver guías</a>}>
        Vuelve pronto.
      </EmptyState>,
    );
    expect(out).toContain("Sin ofertas");
    expect(out).toContain("Vuelve pronto.");
    expect(out).toContain("Ver guías");
  });
  it("announces itself only when asked", () => {
    expect(html(<EmptyState title="A" />)).not.toContain("role=");
    expect(html(<EmptyState title="A" live />)).toContain('role="status"');
  });
});

describe("Skeleton", () => {
  it("is decorative and renders the requested lines", () => {
    const out = html(<Skeleton lines={3} />);
    expect(out).toContain('aria-hidden="true"');
    expect(out.match(/<span class="[^"]*bone/g)).toHaveLength(3);
  });
});

describe("StatBar and Progress", () => {
  it("StatBar is a description list", () => {
    const out = html(<StatBar items={[{ label: "Guías", value: 12 }]} />);
    expect(out).toContain("<dl");
    expect(out).toContain("<dt");
  });
  it("Progress exposes progressbar semantics and clamps", () => {
    const out = html(<Progress value={150} max={100} label="Perfil" />);
    expect(out).toContain('role="progressbar"');
    expect(out).toContain('aria-valuenow="100"');
    expect(out).toContain('aria-label="Perfil"');
    expect(html(<Progress value={1} max={4} label="Pasos" variant="ring" />)).toContain("25%");
  });
});

describe("Sheet", () => {
  it("is a labelled native dialog placed as a bottom sheet", () => {
    const out = html(
      <Sheet open={false} onClose={() => {}} title="Filtros">
        <p>contenido</p>
      </Sheet>,
    );
    expect(out).toMatch(/^<dialog /);
    expect(out).toContain("aria-labelledby=");
    expect(out).toContain("bottom");
    expect(out).toContain("Filtros");
    expect(out).toContain('aria-label="Cerrar"');
  });

  it("supports fullscreen placement, custom id, and visually hidden title", () => {
    const out = html(
      <Sheet
        id="menu-movil"
        open={false}
        onClose={() => {}}
        title="Menú principal"
        hideTitle
        placement="fullscreen"
      >
        <p>enlaces</p>
      </Sheet>,
    );
    expect(out).toMatch(/^<dialog /);
    expect(out).toContain('id="menu-movil"');
    expect(out).toContain('data-placement="fullscreen"');
    expect(out).toContain("aria-labelledby=");
    expect(out).toContain("Menú principal");
    expect(out).toContain('class="sr-only"');
    expect(out).not.toContain('aria-label="Cerrar"');
  });
});

describe("Segmented", () => {
  it("Segmented is a radiogroup with a roving tabindex", () => {
    const out = html(
      <Segmented
        label="Orden"
        value="b"
        onChange={() => {}}
        options={[
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ]}
      />,
    );
    expect(out).toContain('role="radiogroup"');
    expect(out).not.toContain('aria-disabled="true"');
    expect(out.match(/role="radio"/g)).toHaveLength(2);
    expect(out.match(/tabindex="0"/g)).toHaveLength(1);
    expect(out).toContain('aria-checked="true"');
  });

  it("marks the radiogroup aria-disabled and disables every radio button when disabled", () => {
    const out = html(
      <Segmented
        label="Proveedor"
        value="a"
        disabled
        onChange={() => {}}
        options={[
          { value: "a", label: "Gemini" },
          { value: "b", label: "Claude" },
        ]}
      />,
    );
    expect(out).toContain('role="radiogroup"');
    expect(out).toContain('aria-disabled="true"');
    expect(out.match(/disabled=""/g)).toHaveLength(2);
  });
});
