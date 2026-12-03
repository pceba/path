import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  MAX_PLACEMENTS_PER_PAGE,
  selectActivePlacements,
  SponsoredSlot,
  type SponsoredPlacement,
} from "./SponsoredSlot";

const NOW = new Date("2027-05-15T12:00:00Z");

function makePlacement(overrides: Partial<SponsoredPlacement> = {}): SponsoredPlacement {
  return {
    id: "pilot-1",
    sponsor: "Firma Ejemplo",
    title: "Programa de prácticas de verano",
    summary: "Convocatoria oficial para estudiantes de últimos cursos en Madrid.",
    href: "https://example.com/programa",
    ctaLabel: "Ver convocatoria oficial",
    industrySlugs: ["consultoria"],
    startsAt: "2027-04-01T00:00:00Z",
    expiresAt: "2027-06-30T23:59:59Z",
    kind: "programa",
    ...overrides,
  };
}

describe("selectActivePlacements", () => {
  it("excludes placements before startsAt, after expiresAt, or with invalid dates", () => {
    const placements = [
      makePlacement({ id: "active" }),
      makePlacement({
        id: "future",
        startsAt: "2027-06-01T00:00:00Z",
        expiresAt: "2027-07-01T00:00:00Z",
      }),
      makePlacement({
        id: "expired",
        startsAt: "2027-01-01T00:00:00Z",
        expiresAt: "2027-04-30T23:59:59Z",
      }),
      makePlacement({
        id: "invalid-date",
        startsAt: "not-a-date",
        expiresAt: "2027-07-01T00:00:00Z",
      }),
      makePlacement({
        id: "inverted-window",
        startsAt: "2027-07-01T00:00:00Z",
        expiresAt: "2027-04-01T00:00:00Z",
      }),
    ];

    const selected = selectActivePlacements(placements, { now: NOW });
    expect(selected.map((p) => p.id)).toEqual(["active"]);
  });

  it("filters by industrySlug when provided", () => {
    const placements = [
      makePlacement({ id: "consultoria-only", industrySlugs: ["consultoria"] }),
      makePlacement({ id: "ib-only", industrySlugs: ["banca-de-inversion"] }),
      makePlacement({ id: "multi", industrySlugs: ["consultoria", "big-law"] }),
    ];

    const selected = selectActivePlacements(placements, {
      industrySlug: "consultoria",
      now: NOW,
    });
    expect(selected.map((p) => p.id)).toEqual(["consultoria-only", "multi"]);
  });

  it("caps active placements strictly at MAX_PLACEMENTS_PER_PAGE (3)", () => {
    expect(MAX_PLACEMENTS_PER_PAGE).toBe(3);

    const placements = Array.from({ length: 5 }, (_, index) =>
      makePlacement({ id: `pilot-${index + 1}`, title: `Programa ${index + 1}` }),
    );

    const selected = selectActivePlacements(placements, { now: NOW });
    expect(selected).toHaveLength(3);
    expect(selected.map((p) => p.id)).toEqual(["pilot-1", "pilot-2", "pilot-3"]);
  });

  it("rejects placements whose href is not a valid https:// URL", () => {
    const placements = [
      makePlacement({ id: "valid-https", href: "https://example.com/programa" }),
      makePlacement({ id: "http-only", href: "http://example.com/programa" }),
      makePlacement({ id: "js-uri", href: "javascript:alert(1)" }),
      makePlacement({ id: "data-uri", href: "data:text/html,<h1>x</h1>" }),
      makePlacement({ id: "relative", href: "/industrias/consultoria" }),
      makePlacement({ id: "malformed-https", href: "https://" }),
    ];

    const selected = selectActivePlacements(placements, { now: NOW });
    expect(selected.map((p) => p.id)).toEqual(["valid-https"]);
  });
});

describe("SponsoredSlot", () => {
  it("renders nothing when the sponsorships feature flag is off", () => {
    const element = SponsoredSlot({ placements: [makePlacement()], now: NOW, env: {} });
    expect(element).toBeNull();

    const html = renderToStaticMarkup(
      <SponsoredSlot placements={[makePlacement()]} now={NOW} env={{}} />,
    );
    expect(html).toBe("");
  });

  it("renders nothing when the flag is on but no placements are active", () => {
    const expired = makePlacement({
      id: "expired-only",
      startsAt: "2027-01-01T00:00:00Z",
      expiresAt: "2027-02-01T00:00:00Z",
    });

    const html = renderToStaticMarkup(
      <SponsoredSlot
        placements={[expired]}
        now={NOW}
        env={{ NEXT_PUBLIC_SPONSORSHIPS_ENABLED: "true" }}
      />,
    );
    expect(html).toBe("");
  });

  it("renders the Patrocinado badge and rel=sponsored external link when enabled", () => {
    const placement = makePlacement();
    const html = renderToStaticMarkup(
      <SponsoredSlot
        placements={[placement]}
        industrySlug="consultoria"
        now={NOW}
        env={{ NEXT_PUBLIC_SPONSORSHIPS_ENABLED: "true" }}
      />,
    );

    expect(html).toContain("<aside");
    expect(html).toContain('aria-label="Programas y eventos patrocinados"');
    expect(html).toContain('aria-label="Contenido patrocinado"');
    expect(html).toContain(">Patrocinado<");
    expect(html).toContain(placement.sponsor);
    expect(html).toContain(placement.title);
    expect(html).toContain(placement.summary);
    expect(html).toContain(`href="${placement.href}"`);
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="sponsored noopener noreferrer"');
    expect(html).toContain('href="/legal/patrocinio"');
  });

  it("never renders expired or not-yet-started placements", () => {
    const placements = [
      makePlacement({ id: "visible", title: "Programa activo" }),
      makePlacement({
        id: "expired",
        title: "Programa caducado",
        startsAt: "2027-01-01T00:00:00Z",
        expiresAt: "2027-03-01T00:00:00Z",
      }),
      makePlacement({
        id: "upcoming",
        title: "Programa futuro",
        startsAt: "2027-06-01T00:00:00Z",
        expiresAt: "2027-08-01T00:00:00Z",
      }),
    ];

    const html = renderToStaticMarkup(
      <SponsoredSlot
        placements={placements}
        now={NOW}
        env={{ NEXT_PUBLIC_SPONSORSHIPS_ENABLED: "true" }}
      />,
    );

    expect(html).toContain("Programa activo");
    expect(html).not.toContain("Programa caducado");
    expect(html).not.toContain("Programa futuro");
  });

  it("caps rendered cards strictly at 3 when more than 3 placements are active", () => {
    const placements = Array.from({ length: 5 }, (_, index) =>
      makePlacement({
        id: `active-${index + 1}`,
        title: `Convocatoria ${index + 1}`,
      }),
    );

    const html = renderToStaticMarkup(
      <SponsoredSlot
        placements={placements}
        now={NOW}
        env={{ NEXT_PUBLIC_SPONSORSHIPS_ENABLED: "true" }}
      />,
    );

    const badges = html.match(/aria-label="Contenido patrocinado"/g) ?? [];
    expect(badges).toHaveLength(3);
    expect(html).toContain("Convocatoria 1");
    expect(html).toContain("Convocatoria 2");
    expect(html).toContain("Convocatoria 3");
    expect(html).not.toContain("Convocatoria 4");
    expect(html).not.toContain("Convocatoria 5");
  });
});
