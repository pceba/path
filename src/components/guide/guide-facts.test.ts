import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { GUIDE_FACTS } from "../../../content/industrias/facts";

/** "23.635 M€" -> ["23.635"]; "8,5/10" -> ["8,5", "10"]. */
const numbers = (text: string) => text.match(/\d+(?:[.,]\d+)*/g) ?? [];

const chapterText = (key: string) =>
  readFileSync(path.join(process.cwd(), "content", "industrias", `${key}.mdx`), "utf8");

describe("key figures at the top of a chapter", () => {
  for (const [key, facts] of Object.entries(GUIDE_FACTS)) {
    it(key, () => {
      expect(facts.length).toBeGreaterThanOrEqual(3);
      expect(facts.length).toBeLessThanOrEqual(4);
      const source = chapterText(key);
      const cited = new Set([...source.matchAll(/<Cite\s+n=\{(\d+)\}/g)].map((m) => Number(m[1])));
      const inText = new Set(numbers(source.replace(/<Cite[^>]*>/g, " ")));
      for (const f of facts) {
        expect(cited, `${f.label}: source ${f.cite} is not cited in the chapter`).toContain(f.cite);
        for (const n of numbers(`${f.value} ${f.note ?? ""} ${f.label}`)) {
          expect([...inText], `${f.label}: ${n} is not in the chapter`).toContain(n);
        }
      }
    });
  }
});
