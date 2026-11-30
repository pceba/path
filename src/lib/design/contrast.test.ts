import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * Reads src/styles/tokens.css and proves WCAG 2.2 contrast for every text/background pair we
 * use, in the three token sets: light, dark, and the `.inverse` panel. 4.5:1 for text, 3:1 for
 * UI (focus ring, control borders). The same rows are printed in docs/design/tokens.md; run
 * `PRINT_CONTRAST=1 npx vitest run src/lib/design` to regenerate them.
 */

const root = process.cwd();
const css = readFileSync(join(root, "src/styles/tokens.css"), "utf8");
const doc = readFileSync(join(root, "docs/design/tokens.md"), "utf8");

// ---- Parse tokens.css -----------------------------------------------------------------------

type Decls = Map<string, string>;

/** Capture group `i` of a match (always present for the groups used here). */
const grp = (m: RegExpMatchArray, i: number): string => m[i] ?? "";

function parseBlocks(source: string): { selector: string; media: string; decls: Decls }[] {
  const stripped = source.replace(/\/\*[\s\S]*?\*\//g, "");
  const blocks: { selector: string; media: string; decls: Decls }[] = [];
  const stack: string[] = [];
  let buf = "";
  for (const ch of stripped) {
    if (ch === "{") {
      stack.push(buf.trim());
      buf = "";
    } else if (ch === "}") {
      const selector = stack.pop() ?? "";
      const decls: Decls = new Map();
      for (const d of buf.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g))
        decls.set(grp(d, 1), grp(d, 2).trim());
      if (decls.size > 0) blocks.push({ selector, media: stack.join(" "), decls });
      buf = "";
    } else buf += ch;
  }
  return blocks;
}

const blocks = parseBlocks(css);
const rootDecls: Decls = new Map();
const reducedMotion = blocks.find(
  (b) => b.selector === ":root" && b.media.includes("prefers-reduced-motion: reduce"),
);
for (const b of blocks) {
  if (b.selector === ":root" && b.media === "") for (const [k, v] of b.decls) rootDecls.set(k, v);
}
const inverseDecls = blocks.find((b) => b.selector === ".inverse")?.decls ?? new Map();

type Theme = "light" | "dark" | "inverse";
const THEMES: Theme[] = ["light", "dark", "inverse"];

function splitArgs(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of s) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

/** Replaces var() and light-dark() until only a concrete colour expression is left. */
function resolve(value: string, theme: Theme, depth = 0): string {
  if (depth > 20) throw new Error(`token cycle near ${value}`);
  let v = value;
  const lookup = (name: string): string => {
    const raw = (theme === "inverse" ? inverseDecls.get(name) : undefined) ?? rootDecls.get(name);
    if (raw === undefined) throw new Error(`undefined token ${name}`);
    return resolve(raw, theme, depth + 1);
  };
  // var(--x) (no fallbacks are used in tokens.css)
  v = v.replace(/var\(\s*(--[\w-]+)\s*\)/g, (_, name: string) => lookup(name));
  // light-dark(a, b): innermost first
  for (;;) {
    const i = v.lastIndexOf("light-dark(");
    if (i < 0) break;
    let j = i + "light-dark(".length;
    let d = 1;
    while (d > 0) {
      if (v[j] === "(") d++;
      if (v[j] === ")") d--;
      j++;
    }
    const [light, dark] = splitArgs(v.slice(i + "light-dark(".length, j - 1));
    v = v.slice(0, i) + (theme === "light" ? light : dark) + v.slice(j);
  }
  return v;
}

// ---- Colour maths ---------------------------------------------------------------------------

type RGBA = { r: number; g: number; b: number; a: number }; // r,g,b: 0..255 gamma sRGB

const toLinear = (c: number) => {
  const x = c / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (x: number) => {
  const v = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
  return Math.min(255, Math.max(0, v * 255));
};

function oklchToRgb(L: number, C: number, hDeg: number, a: number): RGBA {
  const h = (hDeg * Math.PI) / 180;
  const A = C * Math.cos(h);
  const B = C * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return {
    r: fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    a,
  };
}

/** Parses hex, oklch() and `color-mix(in <space>, <colour> <p>%, transparent)` (alpha mixes only). */
function parseColor(input: string): RGBA {
  const s = input.trim();
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (m) {
    const hx = grp(m, 1);
    const h = hx.length === 3 ? [...hx].map((c) => c + c).join("") : hx;
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: 1,
    };
  }
  m = /^oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+(none|[\d.]+)\s*(?:\/\s*([\d.]+%?))?\s*\)$/.exec(s);
  if (m) {
    const pct = (v: string) => (v.endsWith("%") ? parseFloat(v) / 100 : parseFloat(v));
    const L = pct(grp(m, 1));
    const alpha = m[4] ? pct(grp(m, 4)) : 1;
    const hue = grp(m, 3);
    return oklchToRgb(L, parseFloat(grp(m, 2)), hue === "none" ? 0 : parseFloat(hue), alpha);
  }
  m = /^color-mix\(\s*in\s+\w+\s*,\s*(.+?)\s+([\d.]+)%\s*,\s*transparent\s*\)$/.exec(s);
  if (m) {
    const c = parseColor(grp(m, 1));
    return { ...c, a: c.a * (parseFloat(grp(m, 2)) / 100) };
  }
  throw new Error(`cannot parse colour: ${input}`);
}

/** Alpha-composites fg over an opaque backdrop (in gamma sRGB: a close approximation of oklch mixing). */
function over(fg: RGBA, bg: RGBA): RGBA {
  const mix = (f: number, b: number) => f * fg.a + b * (1 - fg.a);
  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), a: 1 };
}

const luminance = (c: RGBA) =>
  0.2126 * toLinear(c.r) + 0.7152 * toLinear(c.g) + 0.0722 * toLinear(c.b);
const ratio = (a: RGBA, b: RGBA) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

function color(token: string, theme: Theme): RGBA {
  const rootValue = rootDecls.get(token);
  const raw = (theme === "inverse" ? inverseDecls.get(token) : undefined) ?? rootValue;
  if (raw === undefined) throw new Error(`undefined token ${token}`);
  return parseColor(resolve(raw, theme));
}

// ---- The pairs ------------------------------------------------------------------------------

type Pair = {
  fg: string;
  bg: string;
  /** Token the (translucent) background is composited over, when `bg` has alpha. */
  under?: string;
  min: number; // 4.5 text, 3 UI
  kind: "text" | "ui";
  note?: string;
};

const T = (fg: string, bg: string, note?: string, under?: string): Pair => ({
  fg,
  bg,
  under,
  min: 4.5,
  kind: "text",
  note,
});
const U = (fg: string, bg: string, note?: string): Pair => ({
  fg,
  bg,
  min: 3,
  kind: "ui",
  note,
});

export const PAIRS: Pair[] = [
  T("--color-text", "--color-bg"),
  T("--color-text", "--color-surface"),
  T("--color-text", "--color-sunken"),
  T("--color-text-body", "--color-bg"),
  T("--color-text-body", "--color-surface"),
  T("--color-text-body", "--color-sunken"),
  T("--color-text-muted", "--color-bg", "weakest text pair"),
  T("--color-text-muted", "--color-surface"),
  T("--color-text-muted", "--color-sunken"),
  T("--color-accent", "--color-bg", "links"),
  T("--color-accent", "--color-surface"),
  T("--color-accent", "--color-sunken"),
  T("--color-accent-hover", "--color-bg", "link hover"),
  T("--color-accent-hover", "--color-surface"),
  T("--color-accent-contrast", "--color-accent", "teal button"),
  T("--color-accent-contrast", "--color-accent-hover", "teal button, hover"),
  T("--color-bg", "--color-text", "ink button (primary)"),
  T("--color-bg", "--color-danger", "danger button hover"),
  T("--color-success", "--color-bg"),
  T("--color-success", "--color-surface"),
  T("--color-danger", "--color-bg"),
  T("--color-danger", "--color-surface"),
  T("--color-text", "--color-accent-soft", "active chip", "--color-bg"),
  T("--color-accent", "--color-accent-soft", "active chip", "--color-bg"),
  T("--color-text", "--color-warning", "warning tag (18% tint)", "--color-surface"),
  T("--color-support-contrast", "--color-support", "salvia highlight fill"),
  T("--color-text", "--color-support-soft", "salvia marker tint", "--color-bg"),
  T("--color-text", "--color-support-soft", "salvia marker tint", "--color-surface"),
  T("--color-text-muted", "--texture-grain-ink", "page grain, strongest pixel", "--color-bg"),
  T("--color-accent", "--texture-grain-ink", "page grain, strongest pixel", "--color-bg"),
  U("--color-focus", "--color-bg", "focus ring"),
  U("--color-focus", "--color-surface"),
  U("--color-border-control", "--color-bg", "input, select, textarea edge"),
  U("--color-border-control", "--color-surface"),
];

/** Alpha of the tint used by each translucent background (matches the CSS that uses it). */
const TINT_ALPHA: Record<string, number> = { "--color-warning": 0.18 };

function bgFor(p: Pair, theme: Theme): RGBA {
  const c = color(p.bg, theme);
  if (!p.under) return c;
  const base = color(p.under, theme);
  const alpha = TINT_ALPHA[p.bg];
  const tinted = alpha !== undefined ? { ...c, a: alpha } : c;
  return over(tinted, base);
}

function measure(p: Pair, theme: Theme): number {
  const bg = bgFor(p, theme);
  const fg = color(p.fg, theme);
  return ratio(fg.a < 1 ? over(fg, bg) : fg, bg);
}

const fmt = (n: number) => n.toFixed(2);

/** One markdown row per pair, as printed in docs/design/tokens.md. */
export function tableRow(p: Pair): string {
  const cells = THEMES.map((t) => fmt(measure(p, t)));
  const bg = p.under ? `${p.bg} over ${p.under}` : p.bg;
  return `| \`${p.fg}\` | \`${bg}\` | ${p.min} | ${cells.join(" | ")} | ${p.note ?? ""} |`;
}

describe("contrast: tokens.css (light, dark, .inverse)", () => {
  it("parses the file", () => {
    expect(rootDecls.size).toBeGreaterThan(60);
    expect(inverseDecls.size).toBeGreaterThan(10);
  });

  for (const theme of THEMES) {
    describe(theme, () => {
      for (const p of PAIRS) {
        const label = `${p.fg} on ${p.bg}${p.under ? ` over ${p.under}` : ""}`;
        it(`${label} >= ${p.min}:1`, () => {
          expect(measure(p, theme)).toBeGreaterThanOrEqual(p.min);
        });
      }
    });
  }

  it("keeps docs/design/tokens.md in sync with the measured ratios", () => {
    if (process.env.PRINT_CONTRAST) console.log(PAIRS.map(tableRow).join("\n"));
    // Prettier pads table cells, so compare with whitespace around pipes removed.
    const norm = (s: string) => s.replace(/\s*\|\s*/g, "|").replace(/\s+/g, " ");
    const normDoc = norm(doc);
    for (const p of PAIRS) {
      expect(normDoc, `missing or stale row: ${tableRow(p)}`).toContain(norm(tableRow(p)));
    }
  });
});

describe("tokens.css structure", () => {
  it("every --color-* token in :root is a light-dark() pair or derived from one", () => {
    const standalone: string[] = [];
    for (const [name, value] of rootDecls) {
      if (!name.startsWith("--color-")) continue;
      if (/light-dark\(|var\(|color-mix\(/.test(value)) continue;
      standalone.push(`${name}: ${value}`);
    }
    expect(standalone).toEqual([]);
  });

  it("light and dark values of each pair differ in at least one channel", () => {
    for (const [name, value] of rootDecls) {
      if (!name.startsWith("--color-") || !value.includes("light-dark(")) continue;
      const light = resolve(value, "light");
      const dark = resolve(value, "dark");
      expect(light, name).not.toBe(dark);
    }
  });

  it("never loses a pre-2.0 token name", () => {
    const legacy = [
      "--color-bg",
      "--color-surface",
      "--color-sunken",
      "--color-text",
      "--color-text-body",
      "--color-text-muted",
      "--color-border",
      "--color-rule",
      "--color-accent",
      "--color-accent-hover",
      "--color-accent-contrast",
      "--color-accent-soft",
      "--color-focus",
      "--color-success",
      "--color-danger",
      "--color-glass",
      "--color-scrim",
      "--color-panel",
      "--font-sans",
      "--font-display",
      "--font-serif",
      "--font-mono",
      "--weight-display",
      "--tracking-display",
      "--tracking-display-lg",
      "--text-xs",
      "--text-sm",
      "--text-base",
      "--text-lg",
      "--text-xl",
      "--text-2xl",
      "--text-3xl",
      "--text-display",
      "--text-hero",
      "--text-band",
      "--text-eyebrow",
      "--text-h1-hero",
      "--text-h1-page",
      "--text-h1-tool",
      "--page-top",
      "--leading-hero",
      "--tracking-hero",
      "--tracking-eyebrow",
      "--leading-tight",
      "--leading-display",
      "--leading-normal",
      "--tracking-label",
      "--measure",
      "--space-1",
      "--space-2",
      "--space-3",
      "--space-4",
      "--space-5",
      "--space-6",
      "--space-8",
      "--space-10",
      "--space-12",
      "--space-16",
      "--space-section",
      "--gutter",
      "--page-max",
      "--header-h",
      "--tap",
      "--radius-sm",
      "--radius-md",
      "--radius-lg",
      "--radius-xl",
      "--radius-2xl",
      "--radius-full",
      "--radius-pill",
      "--shadow-sm",
      "--shadow-float",
      "--shadow-window",
      "--shadow-lift",
      "--ease-out",
      "--ease-in-out",
      "--dur-fast",
      "--dur",
      "--dur-slow",
    ];
    expect(legacy.filter((n) => !rootDecls.has(n))).toEqual([]);
  });

  it("textures are themed tokens that turn off under reduced transparency", () => {
    for (const n of ["grain", "route"]) {
      expect(rootDecls.get(`--texture-${n}`), `--texture-${n}`).toMatch(/^url\("data:image\/svg/);
      expect(rootDecls.has(`--texture-${n}-ink`), `--texture-${n}-ink`).toBe(true);
    }
    const reduced = blocks.find(
      (b) => b.selector === ":root" && b.media.includes("prefers-reduced-transparency: reduce"),
    );
    expect(reduced?.decls.get("--texture-grain-ink")).toBe("transparent");
    expect(reduced?.decls.get("--texture-route-ink")).toBe("transparent");
  });

  it("--radius-pill and --radius-full are one value", () => {
    expect(rootDecls.get("--radius-pill")).toBe("var(--radius-full)");
  });

  it("has elevation 0..4, each with a border", () => {
    for (let i = 0; i <= 4; i++) {
      expect(rootDecls.has(`--elevation-${i}`), `--elevation-${i}`).toBe(true);
      expect(rootDecls.has(`--elevation-${i}-border`), `--elevation-${i}-border`).toBe(true);
    }
  });

  it("z-index scale is strictly increasing in its documented order", () => {
    const order = [
      "below",
      "base",
      "raised",
      "dropdown",
      "sticky",
      "header",
      "overlay",
      "dialog",
      "toast",
      "palette",
    ];
    const values = order.map((n) => Number(rootDecls.get(`--z-${n}`)));
    expect(values.every(Number.isFinite)).toBe(true);
    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect(new Set(values).size).toBe(values.length);
  });

  it("defines the motion tokens and collapses durations under reduced motion", () => {
    for (const n of ["instant", "fast", "base", "slow", "slower"]) {
      expect(rootDecls.has(`--dur-${n}`), `--dur-${n}`).toBe(true);
    }
    for (const n of ["standard", "enter", "exit", "spring"]) {
      expect(rootDecls.get(`--ease-${n}`), `--ease-${n}`).toMatch(/^cubic-bezier\(/);
    }
    expect(reducedMotion, "reduced-motion block").toBeDefined();
    const collapsed = reducedMotion!.decls;
    for (const n of ["instant", "fast", "base", "slow", "slower"]) {
      expect(collapsed.get(`--dur-${n}`), `--dur-${n} under reduced motion`).toBe("0.01ms");
    }
  });
});
