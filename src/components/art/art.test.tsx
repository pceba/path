import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { INDUSTRIES } from "../../../content/catalog";
import { Icon, ICON_NAMES, ICON_SHAPES } from "../icons";
import { CoverArt } from "../marketing/CoverArt";
import { ToolIcon } from "../ui/ToolIcon";
import { NAV_PILLARS, pillarItems } from "../ui/site-data";
import { COVER_SIZES, COVER_SLUGS, coverShapes } from "./cover";
import { CoverSvg, ToolCoverSvg } from "./CoverSvg";
import { EmptyArt, EMPTY_ART_KINDS } from "./EmptyArt";
import { OG_COLORS, OG_PALETTE } from "./palettes";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("cover generator", () => {
  it("has one composition per industry in the catalog", () => {
    expect([...COVER_SLUGS].sort()).toEqual(INDUSTRIES.map((i) => i.slug).sort());
    expect(COVER_SLUGS).toHaveLength(INDUSTRIES.length);
  });

  it("is deterministic: the same slug and size give the same shapes and markup", () => {
    for (const slug of COVER_SLUGS) {
      for (const size of COVER_SIZES) {
        expect(coverShapes(slug, size)).toEqual(coverShapes(slug, size));
        expect(html(<CoverArt slug={slug} size={size} />)).toBe(
          html(<CoverArt slug={slug} size={size} />),
        );
      }
    }
  });

  it("gives every industry its own art", () => {
    const markup = COVER_SLUGS.map((slug) => JSON.stringify(coverShapes(slug)));
    expect(new Set(markup).size).toBe(COVER_SLUGS.length);
  });

  it("drops detail as the size shrinks: hero > card > thumb", () => {
    for (const slug of COVER_SLUGS) {
      const [hero, card, thumb] = COVER_SIZES.map((s) => coverShapes(slug, s).length);
      expect(hero).toBeGreaterThan(card!);
      expect(card).toBeGreaterThan(thumb!);
      expect(thumb).toBeGreaterThan(0);
    }
  });

  it("every cover ends on the lit accent dot (the symbol's goal), at every size", () => {
    for (const slug of COVER_SLUGS) {
      for (const size of COVER_SIZES) {
        expect(coverShapes(slug, size).some((s) => s.fill === "accent")).toBe(true);
      }
    }
  });

  it("web markup is decorative and carries no literal colours (tokens through classes)", () => {
    for (const slug of COVER_SLUGS) {
      const out = html(<CoverArt slug={slug} />);
      expect(out).toContain('aria-hidden="true"');
      expect(out).toContain('focusable="false"');
      expect(out).not.toMatch(/#[0-9a-fA-F]{3,6}\b|rgb\(|hsl\(|var\(/);
      expect(out).not.toContain("<title");
    }
  });

  it("OG markup uses literal colours only: no classes, no CSS variables", () => {
    for (const slug of COVER_SLUGS) {
      const out = html(<CoverSvg slug={slug} palette={OG_PALETTE} />);
      expect(out).not.toContain("class=");
      expect(out).not.toContain("var(");
      expect(out).toContain(OG_COLORS.accent);
    }
    const tool = html(<ToolCoverSvg name="fit" palette={OG_PALETTE} />);
    expect(tool).not.toContain("class=");
    expect(tool).toContain(OG_COLORS.accent);
  });
});

describe("icons", () => {
  it("covers every tool and every state the brief names", () => {
    const states = [
      "success",
      "warning",
      "info",
      "empty",
      "search",
      "filter",
      "external",
      "calendar",
      "bookmark",
      "drag",
      "close",
      "menu",
    ];
    for (const name of states) expect(ICON_NAMES).toContain(name);
    for (const p of NAV_PILLARS) {
      for (const l of pillarItems(p)) expect(l.label.length).toBeGreaterThan(0);
    }
    for (const name of [
      "fit",
      "diagnostic",
      "tracker",
      "offers",
      "alerts",
      "practice",
      "calendar",
    ]) {
      expect(ICON_NAMES).toContain(name);
    }
  });

  it("draws on a 24 px grid with a 1.5 px round stroke in currentColor", () => {
    const out = html(<Icon name="search" />);
    expect(out).toContain('viewBox="0 0 24 24"');
    expect(out).toContain('width="24"');
    expect(out).toContain('stroke="currentColor"');
    expect(out).toContain('stroke-width="1.5"');
    expect(out).toContain('stroke-linecap="round"');
    expect(out).toContain('stroke-linejoin="round"');
  });

  it("is aria-hidden by default and an accessible image only with a title", () => {
    for (const name of ICON_NAMES) {
      const decorative = html(<Icon name={name} />);
      expect(decorative).toContain('aria-hidden="true"');
      expect(decorative).not.toContain("<title");
      const titled = html(<Icon name={name} title="Algo" />);
      expect(titled).toContain('role="img"');
      expect(titled).toContain("<title>Algo</title>");
      expect(titled).not.toContain("aria-hidden");
    }
  });

  it("has geometry for every name and no hard-coded colours", () => {
    for (const name of ICON_NAMES) {
      expect(ICON_SHAPES[name].length).toBeGreaterThan(0);
      expect(html(<Icon name={name} />)).not.toMatch(/#[0-9a-fA-F]{3,6}\b|rgb\(/);
    }
  });

  it("ToolIcon keeps its props and renders the same icon", () => {
    expect(html(<ToolIcon name="fit" className="x" />)).toBe(
      html(<Icon name="fit" className="x" />),
    );
  });
});

describe("empty-state illustrations", () => {
  it("has the four kinds, all decorative", () => {
    expect([...EMPTY_ART_KINDS]).toEqual(["postings", "tracker", "saved", "dates"]);
    for (const kind of EMPTY_ART_KINDS) {
      const out = html(<EmptyArt kind={kind} />);
      expect(out).toContain('aria-hidden="true"');
      expect(out).toContain(`data-empty-art="${kind}"`);
      expect(out).not.toMatch(/#[0-9a-fA-F]{3,6}\b|rgb\(/);
    }
  });

  it("each kind draws something different", () => {
    const out = EMPTY_ART_KINDS.map((k) => html(<EmptyArt kind={k} />));
    expect(new Set(out).size).toBe(4);
  });
});
