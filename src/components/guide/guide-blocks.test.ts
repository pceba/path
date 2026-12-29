import { describe, expect, it } from "vitest";
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore -- plain ESM read by the MDX compiler, no types
import { columnsFor, kindOf, shapeGuide } from "../../../config/mdx/guide-blocks.mjs";

type Node = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
};
const text = (value: string): Node => ({ type: "text", value });
const el = (tagName: string, ...children: (Node | string)[]): Node => ({
  type: "element",
  tagName,
  properties: {},
  children: children.map((c) => (typeof c === "string" ? text(c) : c)),
});
const root = (...children: Node[]): Node => ({ type: "root", children });
const textOf = (n: Node): string => n.value ?? (n.children ?? []).map(textOf).join("");
const squash = (s: string) => s.replace(/\s+/g, " ").trim();
const item = (term: string, desc: string) => el("li", el("strong", term), ` ${desc}`);

describe("guide blocks", () => {
  it("names each section by its heading", () => {
    expect(kindOf("En 30 segundos")).toBe("summary");
    expect(kindOf("Siguiente paso")).toBe("next");
    expect(kindOf("Paso 2: calcula")).toBe("step");
    expect(kindOf("Despachos españoles")).toBe("topic");
  });

  it("wraps each heading and what follows it, keeping every word", () => {
    const tree = root(el("h2", "Uno"), el("p", "a"), el("h2", "Dos"), el("p", "b"));
    const before = squash(textOf(tree));
    shapeGuide(tree);
    expect(tree.children!.map((s) => s.tagName)).toEqual(["section", "section"]);
    expect(squash(textOf(tree))).toBe(before);
  });

  it("chooses cards for short entries and rows for long or uneven ones", () => {
    expect(columnsFor([10, 12, 9])).toBe(3);
    expect(columnsFor([40, 50])).toBe(2);
    expect(columnsFor([10, 12, 9, 8, 11])).toBe(0);
    expect(columnsFor([80, 12])).toBe(0);
  });

  it("splits a bold-led list into terms and descriptions", () => {
    const list = el("ul", item("Deloitte:", "prácticas"), item("EY:", "verano"));
    shapeGuide(root(el("h2", "Firmas"), list));
    expect(list.properties).toMatchObject({ dataList: "grid", dataCols: "2" });
    expect(squash(textOf(list.children![0]!))).toBe("Deloitte: prácticas");
  });

  it("leaves a list alone when the bold words start a sentence", () => {
    const list = el("ul", item("Revisa", "cada oferta"), item("Compara", "las sedes"));
    shapeGuide(root(el("h2", "Lista"), list));
    expect(list.properties).toEqual({});
  });

  it("turns a run of bold-led paragraphs into one list, and leaves a single one as prose", () => {
    const entry = (term: string) => el("p", el("strong", term), " Proceso abierto.");
    const tree = root(el("h2", "Despachos"), entry("Uría."), entry("Garrigues."), el("p", "Fin."));
    shapeGuide(tree);
    expect(tree.children![0]!.children!.filter((n) => n.tagName).map((n) => n.tagName)).toEqual([
      "h2",
      "ul",
      "p",
    ]);
    const alone = root(el("h2", "Despachos"), entry("Uría."), el("p", "Fin."));
    shapeGuide(alone);
    expect(alone.children![0]!.children!.map((n) => n.tagName)).toEqual(["h2", "p", "p"]);
  });
});
