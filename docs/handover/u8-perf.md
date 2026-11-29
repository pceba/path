# U8 Performance handover

Branch `claude/ws5-u8-perf-aad874`. Report: `docs/audit/perf.md`.

- `scripts/bundle-budget.mjs` + CI step: 200 kB gzip First Load JS per route, WASM only on `/encaje`.
  Run `npm run build && node scripts/bundle-budget.mjs` (`BUDGET_KB` overrides). Max today 165 kB.
- `.github/workflows/lighthouse.yml` + `lighthouserc.json`: `npx @lhci/cli@0.15.x`, 10 routes, mobile,
  median of 3, reports as a workflow artifact (no upload service). a11y/best-practices >= 95 error.
  **Performance >= 95 is `warn`**: local lab runs gave 71-90 (loaded machine, not CI), so a hard gate
  could block every PR. Flip to `error` in `lighthouserc.json` after the first green CI baseline.
  SEO is not asserted (noindex). `@lhci/cli` could not launch Chrome on Windows here: verified the
  numbers with `lighthouse@12` over a debugging port, not LHCI itself.
- Fonts: `layout.tsx` Mono `preload: false` (home FCP -750 ms in my A/B).
- `e2e/perf.spec.ts`: LCP/CLS/TBT proxies on 10 routes (mobile project). `/candidaturas` CLS limit 0.3
  until fixed.

Requests to others (not my files):

1. `next.config.mjs`: try `experimental.inlineCss` (render-blocking CSS ~230-540 ms).
2. `package.json`: modern `browserslist` to drop ~13 kB of legacy polyfills.
3. U7 `/candidaturas`: reserve board height on the server (CLS 0.28, TBT 780 ms), then lower the exception.
4. `.gitignore`: add `.lighthouseci`.
5. U5: keep the home WASM import dynamic and click-only (budget script enforces it).
