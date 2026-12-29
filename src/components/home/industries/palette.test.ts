import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Pablo, 2026-12-01: the home industries block uses only the main green and its tints. The sage (--color-support, #b9c46a) stays elsewhere on the site for now.
const FILES = ["src/components/home/industries/industries.module.css"];

describe("home sage removal", () => {
  for (const file of FILES) {
    it(`${path.basename(file)} has no sage`, () => {
      const css = readFileSync(path.join(process.cwd(), file), "utf8")
        // The header comments may name the token to say it is not used.
        .replace(/\/\*[\s\S]*?\*\//g, "");
      expect(css).not.toMatch(/--color-support/);
      expect(css).not.toMatch(/b9c46a/i);
    });
  }
});
