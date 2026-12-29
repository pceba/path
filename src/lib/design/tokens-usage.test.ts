import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// A `var(--name)` nobody declares is not an error in CSS: the browser drops the whole declaration,
// so a typo leaves text without colour or a button without background. This catches it.
const SRC = path.join(process.cwd(), "src");
const files = readdirSync(SRC, { recursive: true, encoding: "utf8" });
const read = (f: string) => readFileSync(path.join(SRC, f), "utf8");

describe("custom properties", () => {
  it("every var() without a fallback is declared in CSS or set from a component", () => {
    const css = files.filter((f) => f.endsWith(".css")).map((f) => [f, read(f)] as const);
    const declared = new Set<string>();
    for (const [, text] of css)
      for (const m of text.matchAll(/(--[\w-]+)\s*:/g)) declared.add(m[1]!);
    // Inline styles (`"--i": index`) and the font variables next/font creates.
    for (const f of files.filter((f) => /\.tsx?$/.test(f) && !f.includes(".test.")))
      for (const m of read(f).matchAll(/["'`](--[\w-]+)["'`]/g)) declared.add(m[1]!);

    const missing = css.flatMap(([f, text]) =>
      [...text.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/var\(\s*(--[\w-]+)\s*\)/g)]
        .filter((m) => !declared.has(m[1]!))
        .map((m) => `${f.replaceAll("\\", "/")}: ${m[1]}`),
    );
    expect([...new Set(missing)]).toEqual([]);
  });
});
