import { describe, expect, it } from "vitest";
import { resolveInitialMode } from "./PracticeAppFromParams";

describe("resolveInitialMode", () => {
  it("resolves valid ?modo= values directly", () => {
    expect(resolveInitialMode("legal", null)).toBe("legal");
    expect(resolveInitialMode("comportamiento", "big-law")).toBe("comportamiento");
  });

  it("maps ?industria= slugs when ?modo= is absent or unknown", () => {
    expect(resolveInitialMode(null, "banca-de-inversion")).toBe("tecnicas");
    expect(resolveInitialMode(null, "private-equity")).toBe("fusiones");
    expect(resolveInitialMode(null, "big-law")).toBe("legal");
    expect(resolveInitialMode(null, "inteligencia-artificial")).toBe("iadatos");
    expect(resolveInitialMode(null, "data-science")).toBe("iadatos");
    expect(resolveInitialMode(null, "emprendimiento")).toBe("startup");
    expect(resolveInitialMode("invalido", "consultoria")).toBe("consultoria");
  });

  it("returns undefined for unknown values", () => {
    expect(resolveInitialMode("nope", "nada")).toBeUndefined();
    expect(resolveInitialMode(null, null)).toBeUndefined();
  });
});
