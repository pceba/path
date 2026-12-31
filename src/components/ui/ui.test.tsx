import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Accordion } from "./Accordion";
import { Callout } from "./Callout";
import { Card } from "./Card";
import { FOOTER_GROUPS, NAV_PILLARS, pillarItems, ROUTES } from "./site-data";
import { SourceList } from "./SourceList";
import { Cite, formatDate, ReviewedBy } from "./Sources";
import { Tabs } from "./Tabs";
import { Timeline } from "./Timeline";
import { Heading } from "./Typography";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("formatDate", () => {
  it("formats ISO dates in Spanish without Intl", () => {
    expect(formatDate("2026-11-27")).toBe("27 nov 2026");
    expect(formatDate("2027-01-05")).toBe("5 ene 2027");
  });
  it("returns the input when it is not an ISO date", () => {
    expect(formatDate("pronto")).toBe("pronto");
  });
});

describe("primitives", () => {
  it("Heading uses the semantic tag independently of the visual level", () => {
    expect(html(<Heading level="display">Hola</Heading>)).toMatch(/^<h1 /);
    expect(
      html(
        <Heading level="h1" as="h2">
          Hola
        </Heading>,
      ),
    ).toMatch(/^<h2 /);
  });

  it("Card renders one link when href is set and none otherwise", () => {
    expect(html(<Card title="A" href="/a" />)).toContain('href="/a"');
    expect(html(<Card title="B" />)).not.toContain("<a ");
  });

  it("Callout falls back to a Spanish label", () => {
    expect(html(<Callout tone="warning">x</Callout>)).toContain("Ojo");
  });

  it("Tabs wires roles, selection and roving tabindex", () => {
    const out = html(
      <Tabs
        label="t"
        items={[
          { id: "a", label: "A", content: "pa" },
          { id: "b", label: "B", content: "pb" },
        ]}
      />,
    );
    expect(out).toContain('role="tablist"');
    expect(out.match(/role="tab"/g)).toHaveLength(2);
    expect(out).toContain('aria-selected="true"');
    expect(out).toContain('tabindex="-1"');
    expect(out.match(/hidden/g)).toHaveLength(1);
    expect(out).not.toMatch(/class="[^"]*wide[^"]*"/);
  });

  it("Tabs wide prop removes the reading-measure constraint", () => {
    const out = html(
      <Tabs
        wide
        label="Ancho completo"
        items={[
          { id: "a", label: "A", content: "pa" },
          { id: "b", label: "B", content: "pb" },
        ]}
      />,
    );
    expect(out).toMatch(/class="[^"]*wide[^"]*"/);
    expect(out).toContain('role="tablist"');
  });

  it("Accordion uses native details and honours open", () => {
    const out = html(<Accordion items={[{ id: "a", title: "T", content: "c", open: true }]} />);
    expect(out).toContain("<details");
    expect(out).toContain("open");
  });

  it("Timeline is an ordered list", () => {
    expect(html(<Timeline steps={[{ label: "1", title: "A" }]} />)).toContain("<ol");
  });

  it("Cite renders a superscript link with #fuente-N href and accessible label", () => {
    const out = html(<Cite n={12} />);
    expect(out).toMatch(/^<sup /);
    expect(out).toContain('href="#fuente-12"');
    expect(out).toContain('aria-label="Fuente 12"');
    expect(out).toContain(">[12]</a>");
  });

  it("SourceList numbers sources with anchors that Cite links to", () => {
    const out = html(<SourceList sources={[{ title: "S", url: "https://example.org" }]} />);
    expect(out).toContain('id="fuente-1"');
    expect(out).toContain('rel="noopener noreferrer"');
  });

  it("ReviewedBy exposes machine-readable dates", () => {
    const out = html(<ReviewedBy reviewer="Ana" reviewedAt="2026-11-27" />);
    expect(out).toContain('dateTime="2026-11-27"');
    expect(out).toContain("Ana");
    expect(out).not.toContain("Pendiente de revisión");
  });

  it("ReviewedBy marks overdue nextReview as Pendiente de revisión and hides it for future dates", () => {
    const overdue = html(
      <ReviewedBy
        reviewer="Ana"
        reviewedAt="2026-01-10"
        nextReview="2026-07-10"
        today="2026-12-03"
      />,
    );
    expect(overdue).toContain('role="status"');
    expect(overdue).toContain("Pendiente de revisión");
    expect(overdue).toContain('dateTime="2026-07-10"');

    const upcoming = html(
      <ReviewedBy
        reviewer="Ana"
        reviewedAt="2026-11-27"
        nextReview="2027-05-27"
        today="2026-12-03"
      />,
    );
    expect(upcoming).toContain('dateTime="2027-05-27"');
    expect(upcoming).not.toContain("Pendiente de revisión");

    const sameDay = html(
      <ReviewedBy
        reviewer="Ana"
        reviewedAt="2026-06-03"
        nextReview="2026-12-03"
        today="2026-12-03"
      />,
    );
    expect(sameDay).not.toContain("Pendiente de revisión");
  });
});

describe("site data", () => {
  it("has exactly the four pillars of the naming table, in order", () => {
    expect(NAV_PILLARS.map((p) => p.label)).toEqual([
      "Industrias",
      "Preparación",
      "Oportunidades",
      "Comunidad",
    ]);
  });

  it("gives every link a name and a line, and never uses an em dash or a middle dot", () => {
    for (const p of NAV_PILLARS) {
      for (const l of pillarItems(p)) {
        expect(l.label.length).toBeGreaterThan(0);
        expect(l.text.length).toBeGreaterThan(0);
        expect(`${l.label} ${l.text}`).not.toMatch(/[—·]/);
      }
    }
  });

  it("points only at routes of ROUTES", () => {
    const known = new Set<string>(Object.values(ROUTES));
    for (const p of NAV_PILLARS) {
      for (const l of pillarItems(p)) expect(known.has(l.href)).toBe(true);
    }
    for (const g of FOOTER_GROUPS) {
      for (const l of g.links) expect(l.external || known.has(l.href)).toBe(true);
    }
  });

  it("has four footer columns with one account link per session state", () => {
    expect(FOOTER_GROUPS.map((g) => g.title)).toEqual([
      "Explorar",
      "Preparar y aplicar",
      "Comunidad",
      "Path y legal",
    ]);
    const auth = FOOTER_GROUPS.flatMap((g) => g.links).filter((l) => l.auth);
    expect(auth.map((l) => [l.label, l.auth])).toEqual([
      ["Entrar", "out"],
      ["Mi cuenta", "in"],
    ]);
  });
});
