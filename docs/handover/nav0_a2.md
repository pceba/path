# Handover nav0 A2: heuristic and task audit

Branch `claude/nav0-a2-audit-701382`, commits only (no push). Read-only: no app code changed.

**Produced:** `docs/ux/audit.md` (task table, 21 severity-rated findings, naming census, mobile analysis, verdicts on the 8 hypotheses, recommendations) and 126 light PNGs in `docs/screenshots/ux-audit/` (`T<n>-<step>-<1280|375>`, `H-<surface>-<width>`). Step logs are in Appendix A.

**Tasks:** T1 success, T2 partial, T3 partial, T4 success, T5 partial (unverified past sign-in).

**Top findings:**

1. **Severity 4, live on pathcareers.app:** after any in-app navigation to `/encaje` or `/cv` the WASM engine is blocked by the CSP (it allows `wasm-unsafe-eval` only for direct loads, `next.config.mjs:81-106`). Home → «Mi encaje» shows «No hemos podido cargar el motor de ordenación. Recarga la página.»; `/cv` upload shows a raw browser error. Worth a small PR before the redesign.
2. Alerts are unreachable: no public link, palette says «Nada para «alertas».», first mention is the `/entrar` blurb; the page is called «Avisos por email».
3. `/preparacion` has 6 of 6 guides «En preparación», and 3 of 6 industries are placeholders; the nav and home present them as finished.
4. Three or four «front doors» («Empezar» header → `/encaje`, `/empezar` footer-only, `/diagnostico`, home route); 13 concepts with drifting names; no «what next» on tools and guides.
5. Hypotheses: 1, 2, 3, 7, 8 confirmed; 4 half refuted (header has no «Ofertas» link, `NAV_LINKS` is stale); 5, 6 refined. Also found: header menus close on click after hover.

**Open questions for Pablo:** is `ALERTS_LIVE` on in production (public copy promises alerts)? Fix F1 now as its own PR, or fold into Phase 2? Keep the six empty prep guides visible?

**Checks run:** `npm ci`, `npm run build`, `next start` on 5120 (plus 5121 with the e2e mock postings on 5129 for offers); axe on 22 pages x 2 widths (no serious or critical); no horizontal overflow at 375; `prettier --check` on the new doc. Not run: `npm run verify`, Playwright suite (shared ports), signed-in pages, screen reader.

**Servers:** my 5120, 5121 and 5129 are stopped.
