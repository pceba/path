# I1 Performance handover

Branch `claude/w5b-i1-perf-9e9a08`. Numbers and method: `docs/audit/perf.md` ("Wave 5b (I1)").

- `/candidaturas`: `TrackerView` renders the note + a skeleton with the EmptyState box while
  `items === null`. CLS 0.264 -> 0.002. `perf.spec.ts`: CLS < 0.1 on all routes, skeleton in HTML.
- Home: hero title/lead no longer fade; `content-visibility: auto` only on `.tour` and `.try`
  (never above a `Reveal`: its IntersectionObserver never fires in a skipped subtree).
- Rejected with numbers: `inlineCss` (HTML 12 kB -> 684 kB, TBT worse) and `browserslist` (chunk
  byte-identical). `next.config.mjs` and `package.json` untouched.
- LHCI performance stays `warn`: 90-97 on a quiet run, seven routes 90-94 (LCP ~3 s, 8 blocking
  CSS requests, 122 kB gzip React/Next floor). Lab noise here is +-6 points.

Requests (not my files):

1. I2 `layout.tsx`: Geist Mono `display: "optional"` (the home's only shift, 0.017).
2. I2 `nav/`: load `CommandPalette` on first open (shell chunk 18 kB gzip).
3. I5/orchestrator: locally Lighthouse hits `NO_NAVSTART` while `Cross-Origin-Opener-Policy` is
   sent; if the CI `lighthouse` job fails that way, that is why.
4. `.gitignore`: add `.lighthouseci`. 5. After merge re-run LHCI; flip to `error` only if all 10 >= 95.
