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
