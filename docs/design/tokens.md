# Design tokens 2.0

Source of truth: [`src/styles/tokens.css`](../../src/styles/tokens.css). Components read **only**
these variables; a literal colour, size, radius, shadow, z-index or duration in a `*.module.css` is
a bug. Token names are append-only: never rename or remove one, add an alias. Proofs live in
[`src/lib/design/contrast.test.ts`](../../src/lib/design/contrast.test.ts) (it parses `tokens.css`,
so a value that drops below AA fails `npm test`).

## Type

Small steps are fixed (body copy must not drift with the viewport). From `xl` up, each step is a
`clamp()` between its 375 px and 1280 px size.

| Token                                 | 375 px | 768 px | 1280 px | Use                           |
| ------------------------------------- | ------ | ------ | ------- | ----------------------------- |
| `--text-2xs`                          | 11     | 11     | 11      | mockup micro labels only      |
| `--text-caption` (= `--text-eyebrow`) | 12     | 12     | 12      | mono eyebrow, captions        |
| `--text-xs`                           | 13     | 13     | 13      | meta, tags                    |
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

Every `--color-*` token is a `light-dark()` pair (or derived from one by `var()` / `color-mix()`);
the toggle only flips `color-scheme`. The `.inverse` panel re-declares the set as plain dark values
(light-dark() in a custom property resolves where it is declared) and is covered by the same test.

| Token                                         | Role                                                                      |
| --------------------------------------------- | ------------------------------------------------------------------------- |
| `--color-bg / surface / sunken`               | page / raised card, field / well                                          |
| `--color-text / text-body / text-muted`       | headings, body, secondary (the only muted that is ≥ 4.5:1 everywhere)     |
| `--color-accent / -hover / -contrast / -soft` | links, cobalt button, active tint                                         |
| `--color-success / danger / warning`          | state text (success, danger); warning is a hue to tint with `color-mix()` |
| `--color-focus`                               | focus ring (3 px outline, 3:1 on every surface)                           |

### Borders: pick by role, not by look

| Token                    | Role                                                                                                                                                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--color-border`         | hairline between regions (card, header, table row). Decorative, no 3:1 duty.                                                                             |
| `--color-rule`           | stronger divider and hover border.                                                                                                                       |
| `--color-border-control` | edge of an interactive control (input, select, textarea). ≥ 3:1 (WCAG 1.4.11).                                                                           |
| `--color-border-dashed`  | **every** dashed edge (empty state, "not yet" tag, muted card). One token, so the same empty state looks the same on every page. Today = `--color-rule`. |

### Primary button: ink or cobalt

- **Ink** (`Button variant="primary"`, `--color-text` on `--color-bg`): the default and the one
  action of a view: submit, save, "Empezar". Calm; the cobalt is kept for links and focus.
- **Cobalt** (`variant="accent"`, `--color-accent-contrast` on `--color-accent`): a call to action
  on an otherwise empty or promotional surface (404, `/contribuir`, the closing CTA of a guide).
  At most one per screen and never next to an ink primary.

Both pass 4.5:1 in light, dark and inverse (rows below).

## Contrast proofs

WCAG 2.2, ratios computed from `tokens.css` by `contrast.test.ts`. Minimum 4.5:1 for text and
3:1 for UI. Translucent backgrounds (`accent-soft`, the 18 % warning tint) are composited over
the surface named after "over" (in sRGB: a close approximation of the oklch mix).

| Foreground                | Background                             | Min | Light | Dark  | Inverse | Note                         |
| ------------------------- | -------------------------------------- | --- | ----- | ----- | ------- | ---------------------------- |
| `--color-text`            | `--color-bg`                           | 4.5 | 14.71 | 16.74 | 14.07   |                              |
| `--color-text`            | `--color-surface`                      | 4.5 | 15.95 | 15.32 | 12.59   |                              |
| `--color-text`            | `--color-sunken`                       | 4.5 | 13.66 | 17.24 | 15.62   |                              |
| `--color-text-body`       | `--color-bg`                           | 4.5 | 10.80 | 12.30 | 10.34   |                              |
| `--color-text-body`       | `--color-surface`                      | 4.5 | 11.71 | 11.26 | 9.25    |                              |
| `--color-text-body`       | `--color-sunken`                       | 4.5 | 10.03 | 12.66 | 11.48   |                              |
| `--color-text-muted`      | `--color-bg`                           | 4.5 | 5.50  | 7.54  | 7.56    | weakest text pair            |
| `--color-text-muted`      | `--color-surface`                      | 4.5 | 5.96  | 6.90  | 6.77    |                              |
| `--color-text-muted`      | `--color-sunken`                       | 4.5 | 5.11  | 7.76  | 8.39    |                              |
| `--color-accent`          | `--color-bg`                           | 4.5 | 6.18  | 6.68  | 5.62    | links                        |
| `--color-accent`          | `--color-surface`                      | 4.5 | 6.70  | 6.12  | 5.03    |                              |
| `--color-accent`          | `--color-sunken`                       | 4.5 | 5.73  | 6.88  | 6.24    |                              |
| `--color-accent-hover`    | `--color-bg`                           | 4.5 | 8.64  | 9.51  | 7.99    | link hover                   |
| `--color-accent-hover`    | `--color-surface`                      | 4.5 | 9.36  | 8.70  | 7.15    |                              |
| `--color-accent-contrast` | `--color-accent`                       | 4.5 | 6.70  | 6.68  | 6.68    | cobalt button                |
| `--color-accent-contrast` | `--color-accent-hover`                 | 4.5 | 9.36  | 9.51  | 9.51    | cobalt button, hover         |
| `--color-bg`              | `--color-text`                         | 4.5 | 14.71 | 16.74 | 14.07   | ink button (primary)         |
| `--color-bg`              | `--color-danger`                       | 4.5 | 5.64  | 8.25  | 7.19    | danger button hover          |
| `--color-success`         | `--color-bg`                           | 4.5 | 5.59  | 10.92 | 9.18    |                              |
| `--color-success`         | `--color-surface`                      | 4.5 | 6.06  | 10.00 | 8.22    |                              |
| `--color-danger`          | `--color-bg`                           | 4.5 | 5.64  | 8.25  | 7.19    |                              |
| `--color-danger`          | `--color-surface`                      | 4.5 | 6.11  | 7.55  | 6.43    |                              |
| `--color-text`            | `--color-accent-soft over --color-bg`  | 4.5 | 12.73 | 14.88 | 11.69   | active chip                  |
| `--color-accent`          | `--color-accent-soft over --color-bg`  | 4.5 | 5.34  | 5.94  | 4.67    | active chip                  |
| `--color-text`            | `--color-warning over --color-surface` | 4.5 | 13.59 | 10.62 | 8.62    | warning tag (18% tint)       |
| `--color-focus`           | `--color-bg`                           | 3   | 6.18  | 6.68  | 5.62    | focus ring                   |
| `--color-focus`           | `--color-surface`                      | 3   | 6.70  | 6.12  | 5.03    |                              |
| `--color-border-control`  | `--color-bg`                           | 3   | 3.22  | 4.04  | 4.37    | input, select, textarea edge |
| `--color-border-control`  | `--color-surface`                      | 3   | 3.49  | 3.70  | 3.91    |                              |

Decorative, no minimum: `--color-border` on `--color-bg` is about 1.1:1 and `--color-rule` about
1.4:1 in light. That is deliberate (hairlines, not content); anything the user must find uses
`--color-border-control`.

## Rules of thumb

1. Reach for a token; if none fits, ask for one, do not add a literal.
2. New colour token = new `light-dark()` pair + a row in `PAIRS` in `contrast.test.ts` + a row above.
3. Colour is never the only carrier of meaning (state tags keep their text).
4. Text sizes under 12 px are for non-essential micro labels only (`--text-2xs`).
