import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { explainReasons } from "./reasons";

describe("explainReasons", () => {
  it("says what matched and from which field", () => {
    const out = explainReasons([
      "sector: ciencia de datos",
      "puesto: «data analyst»",
      "coincide: SQL, Python",
      "tus habilidades sirven en consultoría: Excel",
      "ubicación: Madrid",
      "presencial, como prefieres",
    ]);
    expect(out.map((e) => e.title)).toEqual([
      "Sector: ciencia de datos",
      "Puesto: «data analyst»",
      "Habilidades que nombra: SQL, Python",
      "Habilidades útiles en consultoría: Excel",
      "Ciudad: Madrid",
      "Presencial",
    ]);
    expect(out[0]?.detail).toContain("«Sectores que te interesan»");
    expect(out[1]?.detail).toContain("«Puestos que buscas»");
    expect(out[2]?.detail).toContain("«Habilidades»");
    expect(out[3]?.detail).toContain("aunque la oferta no las nombre");
    expect(out[4]?.detail).toContain("«Ciudades»");
    expect(out[5]?.detail).toContain("«Trabajo en remoto»");
  });

  it("shows the remote fact once", () => {
    const out = explainReasons(["ubicación: en remoto", "se puede hacer en remoto"]);
    expect(out).toHaveLength(1);
    expect(out[0]?.title).toBe("Se puede hacer en remoto");
  });

  it("keeps a reason it does not know, as the engine wrote it", () => {
    expect(explainReasons(["algo nuevo: x"])).toEqual([{ title: "algo nuevo: x", detail: null }]);
  });

  it("is empty when nothing matched", () => {
    expect(explainReasons([])).toEqual([]);
  });
});

describe("pinned to the Rust matcher", () => {
  // If cw-match changes a reason's wording, this fails and explainReasons must follow.
  const rust = readFileSync(path.resolve(__dirname, "../../../crates/cw-match/src/lib.rs"), "utf8");
  it.each([
    'format!("sector: {}"',
    'format!("puesto: «{}»"',
    'format!("coincide: {}"',
    '"tus habilidades sirven en {}: {}"',
    '"ubicación: en remoto"',
    'format!("ubicación: {}"',
    '"se puede hacer en remoto"',
    '"presencial, como prefieres"',
  ])("the engine still emits %s", (needle) => {
    expect(rust).toContain(needle);
  });
});
