import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

let mockParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useSearchParams: () => mockParams,
}));

import { SemanalStatusNotice } from "./SemanalStatusNotice";

describe("SemanalStatusNotice", () => {
  beforeEach(() => {
    mockParams = new URLSearchParams();
  });

  it("renders nothing when ?estado= is absent or unknown", () => {
    expect(renderToStaticMarkup(<SemanalStatusNotice />)).toBe("");

    mockParams = new URLSearchParams("estado=desconocido");
    expect(renderToStaticMarkup(<SemanalStatusNotice />)).toBe("");

    mockParams = new URLSearchParams("estado=__proto__");
    expect(renderToStaticMarkup(<SemanalStatusNotice />)).toBe("");
  });

  it("renders status notices for confirmado and baja, and alert for enlace-no-valido", () => {
    mockParams = new URLSearchParams("estado=confirmado");
    const confirmed = renderToStaticMarkup(<SemanalStatusNotice className="banner" />);
    expect(confirmed).toContain('class="banner"');
    expect(confirmed).toContain("Suscripción confirmada");
    expect(confirmed).not.toMatch(/class="[^"]*alert[^"]*"/);

    mockParams = new URLSearchParams("estado=baja");
    const unsub = renderToStaticMarkup(<SemanalStatusNotice />);
    expect(unsub).toContain("Baja completada");
    expect(unsub).not.toMatch(/class="[^"]*alert[^"]*"/);

    mockParams = new URLSearchParams("estado=enlace-no-valido");
    const invalid = renderToStaticMarkup(<SemanalStatusNotice />);
    expect(invalid).toMatch(/class="[^"]*alert[^"]*"/);
    expect(invalid).toContain("Ese enlace ya no es válido");
  });
});
