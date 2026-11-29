# Design tokens 2.0

Source of truth: [`src/styles/tokens.css`](../../src/styles/tokens.css). Components read **only**
these variables; a literal colour, size, radius, shadow, z-index or duration in a `*.module.css` is
a bug. Token names are append-only: never rename or remove one, add an alias. Proofs live in
[`src/lib/design/contrast.test.ts`](../../src/lib/design/contrast.test.ts) (it parses `tokens.css`,
so a value that drops below AA fails `npm test`).

## Type

### Families (v7, 2026-11-30)

| Token                   | Face                         | Use                                                                                         |
| ----------------------- | ---------------------------- | ------------------------------------------------------------------------------------------- |
| `--font-display`        | Newsreader, variable, `opsz` | h1-h3, `PageHeader` title, big figures (`Stat`, card values). Weight 500, light 400         |
| `--font-display-italic` | Newsreader italic            | an emphasised word inside a heading (`h1 em`); separate file, never preloaded               |
| `--font-serif`          | alias of `--font-display`    | old name, kept                                                                              |
| `--font-sans`           | Source Sans 3 (400/500/600)  | body, UI, buttons, labels, tables, eyebrows, counters, chapter numbers, badges, h4 and down |
| `--font-mono`           | system monospace stack       | `code` and `pre` only (no webfont)                                                          |

Both faces are self-hosted by `next/font/google` with `display: swap`; only the two upright files
are preloaded. Eyebrows, counters and chapter numbers ("01") are sentence case in the text face
with `font-variant-numeric: var(--numeric-tabular)` (`tabular-nums lining-nums`) and no
letter-spacing: `--tracking-eyebrow` and `--tracking-label` stay as names at `0`.

| Token                                    | Value                      | Note                                     |
| ---------------------------------------- | -------------------------- | ---------------------------------------- |
| `--weight-display` / `-light`            | 500 / 400                  | headings in the serif                    |
| `--tracking-display` / `-lg` / `-hero`   | -0.005 / -0.012 / -0.02 em | the serif needs little negative tracking |
| `--leading-hero` / `-display` / `-tight` | 1.02 / 1.06 / 1.18         | hero, page titles, section headings      |
| `--leading-normal`                       | 1.6                        | body in Source Sans 3                    |

### Scale

Small steps are fixed (body copy must not drift with the viewport). From `xl` up, each step is a
`clamp()` between its 375 px and 1280 px size.

| Token                                 | 375 px | 768 px | 1280 px | Use                           |
| ------------------------------------- | ------ | ------ | ------- | ----------------------------- |
| `--text-2xs`                          | 11     | 11     | 11      | mockup micro labels only      |
| `--text-caption`                      | 12     | 12     | 12      | captions                      |
| `--text-xs` (= `--text-eyebrow`)      | 13     | 13     | 13      | meta, tags, eyebrow           |
| `--text-sm`                           | 15     | 15     | 15      | UI text, buttons, table cells |
| `--text-base`                         | 17     | 17     | 17      | body                          |
| `--text-lg`                           | 19     | 19     | 19      | large body                    |
| `--text-lead`                         | 18     | 19     | 20      | page lead paragraph           |
| `--text-xl`                           | 21     | 22     | 24      | h3                            |
| `--text-2xl`                          | 26     | 29     | 33      | h2                            |
| `--text-3xl` (= `--text-h1-tool`)     | 33     | 39     | 46      | h1 of a tool page             |
| `--text-stat`                         | 41     | 51     | 60      | big numbers in bands          |
| `--text-display` (= `--text-h1-page`) | 42     | 53     | 68      | h1 of a content page          |
| `--text-band`                         | 36     | 49     | 64      | marketing band headlines      |
| `--text-hero` (= `--text-h1-hero`)    | 46     | 71     | 96      | home hero                     |

The wordmark lockup (`wordmark.module.css`, 1.5 rem / 2.25 rem) is a logo, not text: its size is
the only intentional literal font size left.

## Spacing, shape

4-pt grid, `--space-N` = N × 0.25 rem: `0, 0-5 (2px), 1, 1-5 (6px), 2, 3, 4, 5, 6, 7, 8, 10, 12, 16, 20,
24`. Half steps exist for hairline gaps only. Optical offsets that sit between steps (`0.15rem`,
`0.4rem`, `0.55rem`, one-off `calc()`) stay as they are: do not invent a token for them.

Radii: `--radius-xs 2 · sm 6 · md 8 · lg 10 · xl 16 · 2xl 24 · full 9999`. `--radius-pill` is an alias
of `--radius-full` (one value, two valid names; new code writes `--radius-full`).

Media queries cannot read custom properties; breakpoints are written as literals and mean:
`40rem` (phone → tablet), `48rem` (tablet), `64rem` (desktop).

## Elevation

Each level is a shadow plus the border colour that goes with it. Use them as a pair.

| Level           | Shadow             | Border                 | Use                         |
| --------------- | ------------------ | ---------------------- | --------------------------- |
| `--elevation-0` | none               | `--elevation-0-border` | card on the page            |
| `--elevation-1` | 1 px / 2 px blur   | `--elevation-1-border` | active tab, segmented thumb |
| `--elevation-2` | 14 px / 32 px      | `--elevation-2-border` | hovered card, dropdown      |
| `--elevation-3` | 16 px / 40 px      | `--elevation-3-border` | toast, drag preview         |
| `--elevation-4` | ring + long shadow | `--elevation-4-border` | dialog, product window      |

`--shadow-sm|lift|float|window` still work (aliases of levels 1–4). Dark mode has its own shadow
value in each pair (dark surfaces need a heavier, black shadow to read at all).

## Stacking

`--z-below -1 · base 0 · raised 1 · dropdown 10 · sticky 20 · header 40 · overlay 50 · dialog 60 ·
toast 70 · palette 80`. No other number may appear after `z-index:`. Native `<dialog>.showModal()`
lives in the top layer and needs none. Inside a component's own stacking context use `--z-raised`.

## Motion

Durations: `--dur-instant 90 · fast 140 · base 220 · slow 360 · slower 480` ms (`--dur` = `base`),
`--dur-loop 1600` for infinite loops (they are gated by their own `no-preference` query),
`--stagger 70` for sequenced entrances (multiply with `calc()`). Easings: `--ease-standard` (state
changes), `--ease-enter` (decelerate in; = the old `--ease-out`), `--ease-exit` (accelerate out),
`--ease-spring` (small overshoot), `--ease-in-out`.

**Reduced motion lives in one place**: the `@media (prefers-reduced-motion: reduce)` block at the
bottom of `tokens.css` collapses every duration to 0.01 ms and `--stagger` to 0. A component that
only transitions needs no reduced-motion query of its own; transforms that move content across the
screen (reveal, slide-in) still live inside `(prefers-reduced-motion: no-preference)`.

## Colour

Palette v7 C "Piedra y salvia" (2026-11-30): stone ground `#eceee8` / `#0e1211`, ink
`#141a17` / `#e8ebe5`, deep teal accent `#0f5f5a` / `#6cc0b5`, salvia support `#b9c46a` /
`#c9d27e`. Neutrals, borders and shadows carry a faint green-grey cast (oklch hue 160), never
blue-grey.

Every `--color-*` token is a `light-dark()` pair (or derived from one by `var()` / `color-mix()`);
the toggle only flips `color-scheme`. The `.inverse` panel re-declares the set as plain dark values
(light-dark() in a custom property resolves where it is declared) and is covered by the same test.

| Token                                         | Role                                                                         |
| --------------------------------------------- | ---------------------------------------------------------------------------- |
| `--color-bg / surface / sunken`               | page / raised card, field / well                                             |
| `--color-text / text-body / text-muted`       | headings, body, secondary (the only muted that is ≥ 4.5:1 everywhere)        |
| `--color-accent / -hover / -contrast / -soft` | links, focus, teal button, active tint                                       |
| `--color-support / -contrast / -soft`         | salvia fill for highlights and markers, never text; ink on it is `-contrast` |
| `--color-success / danger / warning`          | state text (success, danger); warning is a hue to tint with `color-mix()`    |
| `--color-focus`                               | focus ring (3 px outline, 3:1 on every surface)                              |

### Borders: pick by role, not by look

| Token                    | Role                                                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--color-border`         | hairline between regions (card, header, table row). Decorative, no 3:1 duty.                                                                             |
| `--color-rule`           | stronger divider and hover border.                                                                                                                       |
| `--color-border-control` | edge of an interactive control (input, select, textarea). ≥ 3:1 (WCAG 1.4.11).                                                                           |
| `--color-border-dashed`  | **every** dashed edge (empty state, "not yet" tag, muted card). One token, so the same empty state looks the same on every page. Today = `--color-rule`. |

### Primary button: ink or teal

- **Ink** (`Button variant="primary"`, `--color-bg` on `--color-text`): the default and the one
  action of a view: submit, save, "Empezar". Dark ink on the light theme, light ink on the dark
  one. Calm; the teal is kept for links, focus and the hero's rotating word.
- **Teal** (`variant="accent"`, `--color-accent-contrast` on `--color-accent`): a call to action
  on an otherwise empty or promotional surface (404, `/contribuir`, the closing CTA of a guide).
  At most one per screen and never next to an ink primary.

Both pass 4.5:1 in light, dark and inverse (rows below).

## Texture (v7)

Two inline-SVG textures, used as masks so their ink is a themed token (no image files, no JS).
Utility classes live in [`src/styles/textures.css`](../../src/styles/textures.css); a demo is on
`/dev/ui`.

| Token / class                                           | Use                                                                                 |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `--texture-grain`, `-size`, `-ink`                      | paper grain. On by default behind the page (`body::before`, fixed, 7 % / 4.5 % ink) |
| `.texture-grain`                                        | the grain over an element's own background (a card, a band)                         |
| `--texture-route`, `-ink`                               | a dotted route with waypoints, in the accent at 22 %                                |
| `.texture-route` (+ `--route-size`, `--route-position`) | the route anchored to a corner of a block (default 40 rem, right top)               |

Both inks become `transparent` under `prefers-reduced-transparency: reduce`, and the textures are
hidden in forced colours. They sit behind content (`z-index: var(--z-below)` inside an isolated
block). The page grain is proved like any colour: the contrast table has rows for muted text and
links over the grain ink at full strength (the darkest pixel in light, the lightest in dark).

## Contrast proofs

WCAG 2.2, ratios computed from `tokens.css` by `contrast.test.ts`. Minimum 4.5:1 for text and
3:1 for UI. Translucent backgrounds (`accent-soft`, `support-soft`, the grain ink, the 18 % warning tint) are composited over
the surface named after "over" (in sRGB: a close approximation of the oklch mix).

| Foreground                 | Background                                  | Min | Light | Dark  | Inverse | Note                         |
| -------------------------- | ------------------------------------------- | --- | ----- | ----- | ------- | ---------------------------- |
| `--color-text`             | `--color-bg`                                | 4.5 | 15.10 | 15.67 | 13.76   |                              |
| `--color-text`             | `--color-surface`                           | 4.5 | 16.40 | 14.48 | 12.22   |                              |
| `--color-text`             | `--color-sunken`                            | 4.5 | 13.86 | 16.40 | 15.56   |                              |
| `--color-text-body`        | `--color-bg`                                | 4.5 | 11.15 | 11.53 | 10.12   |                              |
| `--color-text-body`        | `--color-surface`                           | 4.5 | 12.11 | 10.65 | 8.99    |                              |
| `--color-text-body`        | `--color-sunken`                            | 4.5 | 10.24 | 12.06 | 11.44   |                              |
| `--color-text-muted`       | `--color-bg`                                | 4.5 | 5.78  | 7.25  | 7.52    | weakest text pair            |
| `--color-text-muted`       | `--color-surface`                           | 4.5 | 6.28  | 6.70  | 6.68    |                              |
| `--color-text-muted`       | `--color-sunken`                            | 4.5 | 5.31  | 7.59  | 8.50    |                              |
| `--color-accent`           | `--color-bg`                                | 4.5 | 6.40  | 8.84  | 7.76    | links                        |
| `--color-accent`           | `--color-surface`                           | 4.5 | 6.96  | 8.17  | 6.90    |                              |
| `--color-accent`           | `--color-sunken`                            | 4.5 | 5.88  | 9.25  | 8.78    |                              |
| `--color-accent-hover`     | `--color-bg`                                | 4.5 | 9.26  | 11.50 | 10.10   | link hover                   |
| `--color-accent-hover`     | `--color-surface`                           | 4.5 | 10.06 | 10.63 | 8.97    |                              |
| `--color-accent-contrast`  | `--color-accent`                            | 4.5 | 6.96  | 8.84  | 8.84    | teal button                  |
| `--color-accent-contrast`  | `--color-accent-hover`                      | 4.5 | 10.06 | 11.50 | 11.50   | teal button, hover           |
| `--color-bg`               | `--color-text`                              | 4.5 | 15.10 | 15.67 | 13.76   | ink button (primary)         |
| `--color-bg`               | `--color-danger`                            | 4.5 | 5.61  | 8.00  | 7.28    | danger button hover          |
| `--color-success`          | `--color-bg`                                | 4.5 | 5.56  | 10.59 | 9.29    |                              |
| `--color-success`          | `--color-surface`                           | 4.5 | 6.04  | 9.78  | 8.26    |                              |
| `--color-danger`           | `--color-bg`                                | 4.5 | 5.61  | 8.00  | 7.28    |                              |
| `--color-danger`           | `--color-surface`                           | 4.5 | 6.09  | 7.39  | 6.47    |                              |
| `--color-text`             | `--color-accent-soft over --color-bg`       | 4.5 | 13.02 | 13.37 | 10.95   | active chip                  |
| `--color-accent`           | `--color-accent-soft over --color-bg`       | 4.5 | 5.52  | 7.54  | 6.18    | active chip                  |
| `--color-text`             | `--color-warning over --color-surface`      | 4.5 | 13.99 | 9.96  | 8.34    | warning tag (18% tint)       |
| `--color-support-contrast` | `--color-support`                           | 4.5 | 9.38  | 11.68 | 11.68   | salvia highlight fill        |
| `--color-text`             | `--color-support-soft over --color-bg`      | 4.5 | 12.86 | 6.47  | 5.64    | salvia marker tint           |
| `--color-text`             | `--color-support-soft over --color-surface` | 4.5 | 13.62 | 5.92  | 5.13    | salvia marker tint           |
| `--color-text-muted`       | `--texture-grain-ink over --color-bg`       | 4.5 | 5.07  | 6.58  | 6.66    | page grain, strongest pixel  |
| `--color-accent`           | `--texture-grain-ink over --color-bg`       | 4.5 | 5.61  | 8.03  | 6.87    | page grain, strongest pixel  |
| `--color-focus`            | `--color-bg`                                | 3   | 6.40  | 8.84  | 7.76    | focus ring                   |
| `--color-focus`            | `--color-surface`                           | 3   | 6.96  | 8.17  | 6.90    |                              |
| `--color-border-control`   | `--color-bg`                                | 3   | 3.37  | 3.77  | 4.20    | input, select, textarea edge |
| `--color-border-control`   | `--color-surface`                           | 3   | 3.66  | 3.48  | 3.74    |                              |

Decorative, no minimum: `--color-border` on `--color-bg` is about 1.1:1 and `--color-rule` about
1.4:1 in light. That is deliberate (hairlines, not content); anything the user must find uses
`--color-border-control`.

## Rules of thumb

1. Reach for a token; if none fits, ask for one, do not add a literal.
2. New colour token = new `light-dark()` pair + a row in `PAIRS` in `contrast.test.ts` + a row above.
3. Colour is never the only carrier of meaning (state tags keep their text).
4. Text sizes under 12 px are for non-essential micro labels only (`--text-2xs`).
5. No em dash (U+2014) or middle dot (U+00B7) in UI strings or `content/`: use a comma, colon,
   period, parentheses or a line break. `src/lib/design/punctuation.test.ts` enforces it. Page
   titles read `Section | Path`.
