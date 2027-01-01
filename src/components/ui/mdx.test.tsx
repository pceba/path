import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Callout } from "./Callout";
import { PullQuote, uiMdxComponents } from "./mdx";
import { SourceList } from "./SourceList";

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe("PullQuote", () => {
  it("is a figure with a blockquote and an optional attribution", () => {
    const out = html(<PullQuote by="Alguien">Texto</PullQuote>);
    expect(out).toContain("<figure");
    expect(out).toContain("<blockquote");
    expect(out).toContain("<figcaption");
    expect(out).toContain("Alguien");
    expect(html(<PullQuote>Texto</PullQuote>)).not.toContain("<figcaption");
  });

  it("maps a markdown `>` block to the pull quote", () => {
    const Quote = uiMdxComponents.blockquote as React.ComponentType<{ children: React.ReactNode }>;
    expect(html(<Quote>Texto</Quote>)).toContain("<figure");
  });

  it("omits unused and sparse widgets from uiMdxComponents so their CSS does not hoist globally", () => {
    expect(uiMdxComponents.Tabs).toBeUndefined();
    expect(uiMdxComponents.Stat).toBeUndefined();
    expect(uiMdxComponents.Tag).toBeUndefined();
    expect(uiMdxComponents.Timeline).toBeUndefined();
    expect(uiMdxComponents.Accordion).toBeUndefined();
  });
});

describe("Callout", () => {
  it("draws a decorative icon only for a warning or a danger", () => {
    for (const tone of ["warning", "danger"] as const) {
      const out = html(<Callout tone={tone}>x</Callout>);
      expect(out).toContain('aria-hidden="true"');
      expect(out).toContain("<svg");
    }
    for (const tone of ["info", "success"] as const) {
      expect(html(<Callout tone={tone}>x</Callout>)).not.toContain("<svg");
    }
  });

  it("has an inline variant without changing the copy", () => {
    const panel = html(<Callout>Nota</Callout>);
    const inline = html(<Callout variant="inline">Nota</Callout>);
    expect(inline).not.toBe(panel);
    expect(inline).toContain("Nota");
  });
});

describe("SourceList drawer", () => {
  const out = html(
    <SourceList
      sources={[
        { title: "Uno", url: "https://example.org/1" },
        { title: "Dos", url: "https://example.org/2" },
      ]}
    />,
  );
  it("keeps every entry in the HTML, inside a labelled dialog, with a button to open it", () => {
    expect(out).toContain("<dialog");
    expect(out).toContain('id="fuente-1"');
    expect(out).toContain('id="fuente-2"');
    expect(out).toContain("Ver las 2 fuentes");
    expect(out).toContain('aria-haspopup="dialog"');
  });
});
