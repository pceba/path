# U8 Performance audit

Measured 2026-11-29 on a Windows dev machine shared with four other sessions (noisy), `next start`,
Pixel 5 profile at 375 px. Lighthouse 12 (mobile, simulated 4x CPU / slow 4G), one run per route.

## Gates added

- `scripts/bundle-budget.mjs` (CI step after `npm run build`): First Load JS per route <= 200 kB gzip
  (root main files + layout/page/error chunks from the client-reference manifests; the `nomodule`
  polyfills are excluded because modern browsers skip them) and the WASM glue must not be in any
  route's First Load JS except `/encaje` (+ `/dev/encaje`). Dynamic imports pass by design, so U5's
  click-only home import is allowed; a static import fails the build.
- `e2e/perf.spec.ts` (mobile project): LCP < 4 s, CLS < 0.1, TBT approx < 600 ms, <= 1 font preload.
- `.github/workflows/lighthouse.yml` + `lighthouserc.json`: `npx @lhci/cli`, 10 routes, mobile,
  median of 3. Accessibility and best-practices >= 95 are errors. **Performance >= 95 is a warning
  for now** (see below). SEO is not asserted: the site is `noindex` until launch, which Lighthouse
  reports as a failed SEO audit.

## First Load JS (gzip, kB)

Max 165.2 `/practica`, 162.9 `/candidaturas`, 160-161 guides, `/ofertas`, `/encaje`, `/calendario`;
home 154; routes with no heavy client island 151.3. About 132 kB is the shared React/Next runtime
every route pays (`/_global-error`, the floor).

## Lighthouse (local, mobile)

| Route         | Perf | A11y | BP  | LCP   | TBT    |
| ------------- | ---- | ---- | --- | ----- | ------ |
| /             | 81   | 100  | 100 | 3.5 s | 370 ms |
| /calendario   | 85   | 98   | 100 | 3.1 s | 350 ms |
| /candidaturas | 71   | 100  | 100 | 3.6 s | 780 ms |
| /diagnostico  | 89   | 100  | 100 | 3.2 s | 260 ms |
| /encaje       | 84   | 100  | 100 | 3.1 s | 410 ms |
| /preparacion  | 90   | 100  | 100 | 3.0 s | 250 ms |

`/empezar`, `/industrias`, `/industrias/big-law`, `/ofertas` failed with NO_NAVSTART (Chrome
launched by hand, machine under load); the first big-law run scored 82 / 100 / 100. CLS is ~0 everywhere.
Accessibility 98 on `/calendario` is the one item under the gate.

## Fonts (measured, 7 runs, 4x CPU, 1.6 Mbps, 150 ms RTT)

Before: Geist and Geist Mono both preloaded (52 kB on the critical path). After: Mono is
`preload: false` (Geist stays preloaded). Home FCP 2636 -> 1888 ms, LCP 4140 -> 3052 ms; other routes
within noise (-0..300 ms), never worse. Geist is a variable font: the three declared weights
resolve to the same woff2 files, so no extra bytes. Subsets stay `latin` (Spanish needs only that;
Next already splits latin-ext by unicode-range, loaded only on demand). Note `font-weight: 700/650`
is used in CSS but the face stops at 600, so it renders as 600 (visual, left alone).

## Top three wins found (not mine to edit)

1. **Render-blocking CSS**: 3 stylesheets (~28 kB) delay first paint by ~230-540 ms. Next's
   `experimental.inlineCss` (`next.config.mjs`) would inline them. Biggest single lever for LCP.
2. **Legacy JS in the framework chunk** (`34rjkinfk6d4p.js`, 73 kB gz): ~13 kB of polyfills
   (`Array.prototype.at/flat`...). A modern `browserslist` in `package.json` removes them.
3. **`/candidaturas`**: TBT 780 ms and CLS 0.28 in Chromium (footer is visible, then the board
   hydrates and pushes it away). Render the column skeleton at final height on the server (U7).

## What wave-5 pages should avoid

- Static imports of the WASM engine, or of a large library in a shared component (budget fails).
- Layouts whose height changes on hydration (reserve space, use `Skeleton`).
- Animations on the LCP element (U3: never delay or fade in the first screen's heading).
- Large hero art as CSS backgrounds without dimensions; prefer inline SVG (U4 does).
- More than one preloaded font; adding a third family.

## Images

No `<img>` in `src/`, `next/image` unused, no MDX images in `content/`. All art is inline SVG.

## Wave 5b (I1): what changed and what it measured

Method: Lighthouse 12, mobile, simulated 4x CPU / slow 4G, `next start`, median of 3 runs, Chrome 158
on the same Windows machine that runs five other sessions, so **absolute scores move ±6 points
between identical runs** (the same page gave 68-86 in one batch). Only the deterministic rows below
are claims; score deltas inside the noise are reported as noise. Lighthouse needs a proxy that drops
`Cross-Origin-Opener-Policy` locally (otherwise `NO_NAVSTART`, which is also why U8 could not run LHCI
on Windows): a 12-line node proxy in front of `next start` (not committed).

Changes kept:

| Change                                                                                                                                                  | Evidence                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `/candidaturas`: server renders the storage note and a skeleton with the empty-state box (24.6 rem phone / 21.5 rem from 768 px) instead of "Cargando…" | CLS 0.264 -> 0.002 (3-run medians, quiet machine); the LCP element is now server text, not the hydrated empty state |
| Home hero: title and lead no longer fade in (`rise` only on buttons and mono line)                                                                      | LCP element is the `h1`, painted with the first frame                                                               |
| Home: `content-visibility: auto` on the tour and "Prueba Encaje aquí" roots                                                                             | TBT 430 -> 180-190 ms on a quiet run; a loaded A/B showed no difference (noise)                                     |
| `e2e/perf.spec.ts`: CLS < 0.1 on every route (exception removed), skeleton-in-HTML test                                                                 | green                                                                                                               |

Tried and rejected (measured):

- `experimental.inlineCss`: removes the 8 render-blocking stylesheets but Next also writes the CSS
  into the RSC payload three times: `/preparacion` HTML 12.7 kB -> 684 kB (111 kB gzip), home 790 kB.
  FCP did not improve (1437 vs 1451 ms) and home TBT went 430 -> 1045 ms (score 79 -> 65). Off.
- `browserslist` (default list, then chrome 120 / safari 17.2): the framework chunk is byte-identical.
  The "13 kB of legacy JS" is Next's own `polyfill-module` (`x in String.prototype || ...` guards,
  ~1.3 kB real, none runs on a modern browser). Nothing to remove from here; left out of `package.json`.
- `content-visibility: auto` on every home `.block`: faster, but an IntersectionObserver inside a
  skipped subtree never fires, so four `Reveal` sections stayed `opacity: 0` after a full scroll. Never
  put it on, or above, a `Reveal`.

Last full run (quiet machine, 10 routes): perf 91 / 94 / 90 / 94 / 93 / 95 / 97 / 93 / 93 / 95
(`/`, `/empezar`, `/industrias`, big-law, `/preparacion`, `/diagnostico`, `/encaje`, `/ofertas`,
`/candidaturas`, `/calendario`); a11y and best-practices >= 98 everywhere; CLS <= 0.092. The gate
stays `warn`: seven routes are 90-94. What holds them: LCP ~2.9-3.1 s with FCP ~1.4 s. In the lab
that is the HTTP/1.1 localhost server with 8 render-blocking CSS requests plus the 122 kB gzip React +
Next runtime (the floor on every route, 48 + 73 kB). Next levers, none in this stream's files:
fewer/smaller CSS chunks (unused CSS 13 kB), lazy `CommandPalette` (shell chunk 18 kB gzip, I2), and
`Geist Mono` as `display: "optional"` in `layout.tsx` (the home's only layout shift, 0.017, I2).
