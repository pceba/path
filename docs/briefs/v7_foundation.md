# Brief V1: visual foundation v7 (one session, alone, effort high)

Plan: `docs/design/home-v7-plan.md` (Phase 1). Read `AGENTS.md`, `PROGRESS.md`,
`docs/design/tokens.md`, `src/components/ui/README.md` first. Pablo chose palette **C Piedra y
salvia** and type pair **2 Newsreader + Source Sans 3**. This session runs alone: nothing else is
merging, so you may touch any file the sweep below needs. Do not redesign the home layout or any
page structure; that is Phase 2.

Common rules: branch from local `main`, `npm ci` first, no push, **no new npm dependencies**
(`next/font/google` is already used), commit after each step, UI copy in Spanish, code and docs
in English. Never rename or remove a token: add the new value, alias old names (tokens.css rule).
Own server: `npx next start -p 4600` with `BASE_URL=http://localhost:4600` (add 10 if held).

## 1. Palette C in both themes

Starting values from the chosen swatch (tune for AA, keep the character):

| Role                  | Light     | Dark (start) |
| --------------------- | --------- | ------------ |
| bg (stone)            | `#eceee8` | `#0e1211`    |
| surface               | `#f6f7f3` | `#161b19`    |
| sunken                | `#e2e5de` | `#090b0a`    |
| text (ink)            | `#141a17` | `#e8ebe5`    |
| accent (deep teal)    | `#0f5f5a` | `#6cc0b5`    |
| support (salvia/lima) | `#b9c46a` | `#c9d27e`    |

- Neutrals get a faint green-grey cast, never blue-grey. Borders, rules and controls derive from
  ink, so they match. The support colour is a fill for highlights and markers only, never text.
- Update `themeColor` in `src/app/layout.tsx` and the manifest colours to the new bg values.
- `src/lib/design/contrast.test.ts` must pass; add pairs for the support fill behind ink text.
- The primary button is ink on light and the light ink on dark (not teal), so teal stays for
  links, focus and the rotating word in the hero.

## 2. Type: Newsreader + Source Sans 3

- `next/font/google`: Newsreader (variable, `opsz` axis, weights 400 and 500, italic 400) for
  `--font-display` and `--font-serif`; Source Sans 3 (400, 500, 600) for `--font-sans`. Keep
  `display: swap`, preload only the two faces on the critical path, stay under the bundle budget.
- Headings h1-h3 and the PageHeader title use the display face at weight 400 or 500 with
  optical sizing; body, UI, buttons, labels and tables use Source Sans 3.
- **Geist Mono leaves the UI.** Every eyebrow, counter, kicker, chapter number ("01"), the logo
  wall label and badges switch to Source Sans 3 with `font-variant-numeric: tabular-nums
lining-nums`, sentence case, no letter-spacing tricks. `--font-mono` stays only for `code`
  and `pre`. Remove the Geist and Geist Mono imports.
- Re-tune `--tracking-*` and line heights for the serif; document the scale in `tokens.md`.

## 3. Widths

- Keep `--page-max` (72rem) for reading pages; add `--page-wide: 90rem` and a fluid gutter
  token. Move the tool and listing layouts (`/candidaturas`, `/encaje`, `/ofertas`,
  `/practica`, `/calendario`, `/semana`, `/cv`, `/cuenta`) to the wide container. Document which
  page types use which width in `src/components/ui/README.md`.

## 4. Punctuation guard

- New `src/lib/design/punctuation.test.ts`: fails on `—` (em dash) or `·` (middle dot) in UI
  strings under `src/` (tsx/ts, excluding comments and tests) and in `content/`. Fix every hit
  with a comma, colon, period, parenthesis or a line break; never change a fact or a source. The
  title template becomes `%s | Path`.

## 5. Background system

- Tokens and utility classes for a paper grain (inline SVG noise via `background-image` data
  URI, very low opacity, off under `prefers-reduced-transparency` if supported) and a faint route
  line motif (inline SVG), both themeable. Opt-in classes only; apply the grain to `body` only if
  contrast tests and screenshots still pass. No image files, no runtime JS.

## Checks and handover

`npm run typecheck && npm run lint && npm run format:check && npm test && npm run build &&
node scripts/bundle-budget.mjs && npx playwright test`. Visual baselines will change: regenerate
them with `VISUAL=1` and commit, and take fresh `docs/screenshots/v7/` (home, a guide,
`/encaje`, `/candidaturas`, `/ofertas` at 375 and 1280, light and dark). Handover
`docs/handover/v1-foundation.md` (20 lines max): tokens changed, fonts, widths, punctuation
fixes count, what you could not make AA, what is undone. Final message: branch, commits,
screenshots, what is undone.
