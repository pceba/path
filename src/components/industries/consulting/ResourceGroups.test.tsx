import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResourceGroups } from "./ResourceGroups";

describe("ResourceGroups", () => {
  it("renders hairline editorial list items with h3 headings, publisher eyebrows, and external link notices without Card markup", () => {
    const html = renderToStaticMarkup(<ResourceGroups industry="consultoria" />);

    expect(html).toContain("<details");
    expect(html).toContain("<ul");
    expect(html).toContain("<h3");
    expect(html).toContain(" (se abre en otra pestaña)");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).not.toContain("<article");
    expect(html).not.toMatch(/[—·]/);
  });

  it("renders an empty message when no resources match", () => {
    const html = renderToStaticMarkup(<ResourceGroups industry="nonexistent" />);
    expect(html).toContain("Todavía no hay recursos revisados.");
  });
});
