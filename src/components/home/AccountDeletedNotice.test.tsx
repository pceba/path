import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

let mockParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useSearchParams: () => mockParams,
}));

import { AccountDeletedNotice, stripAccountParam } from "./AccountDeletedNotice";

describe("AccountDeletedNotice", () => {
  beforeEach(() => {
    mockParams = new URLSearchParams();
  });

  it("renders nothing when ?cuenta=eliminada is not present", () => {
    expect(renderToStaticMarkup(<AccountDeletedNotice />)).toBe("");

    mockParams = new URLSearchParams("cuenta=otra");
    expect(renderToStaticMarkup(<AccountDeletedNotice />)).toBe("");
  });

  it("renders a dismissible confirmation notice when ?cuenta=eliminada is present", () => {
    mockParams = new URLSearchParams("cuenta=eliminada");
    const html = renderToStaticMarkup(<AccountDeletedNotice />);

    expect(html).toContain("Tu cuenta y tus datos se han eliminado definitivamente.");
    expect(html).toContain('aria-label="Cerrar el aviso"');
    expect(html).toContain("<button");
  });
});

describe("stripAccountParam", () => {
  it("removes only the cuenta query parameter while preserving other params and hash", () => {
    expect(stripAccountParam("https://path.test/?cuenta=eliminada")).toBe("/");
    expect(stripAccountParam("https://path.test/?cuenta=eliminada&ref=nav#sectores")).toBe(
      "/?ref=nav#sectores",
    );
    expect(stripAccountParam("https://path.test/")).toBeNull();
  });
});
