# PROGRESS

Last updated: 2026-12-26 (Autonomous overnight run, PR 1 opened)

## Current step

- **`main` (`235d5fd`, PR #15 merged):** All 7/7 prep guides, Consultoría v2 (123 claims), Banca
  de Inversión v2 (40 claims), Big Law v2 (45 claims), E22 CV & carta, E26 GDPR 24m cleanup.
- **PR 1 (`feat/hero-redesign-and-home-polish`):**
  - Replaced passive `ReliefArt` hero with conversion-focused Hero + interactive **Expediente
    España** product showcase (`Consultoría`, `Banca`, `Big Law` with real cited BOE / Michael
    Page / Signium data, clickable chapter citations, firm pills, guide + exercise shortcuts,
    and `/diagnostico` footer).
  - Added dual above-the-fold CTAs (`Analizar mi CV en el navegador` -> `/encaje`, `Explorar
    guías` -> `/industrias`), editorial kicker, and 4-point trust micro-bar.
  - Polished LogoWall top framing, non-indexed guide hub banner, and `/encaje` privacy + dropzone.
  - Verified at `1280×800` & `375×812`; updated hero e2e & visual snapshots; all checks green.

## Next task

1. Confirm PR 1 CI + Vercel Preview green, then squash-merge to `main`.
2. **PR 2:** Private repo D3 (`LICENSE`, footer/README copy, `/contribuir` contact email) +
   Security CI 100% green (`gitleaks`, `osv-scanner`, `cargo-deny`) + Dependabot triage.
3. **PR 3:** E31 Inteligencia Artificial & Data Science v2 (10/10 chapters + `claims.yaml`).
4. **PR 4:** Interactive **Exhibit Drill** timed sprint in `/preparacion/ejercicios`.
5. **PR 5:** `LAUNCH_CHECK=1` strict fixes + `/ofertas`, `/calendario`, `/preparacion` UX polish.

## Open threads

- Pablo's human-only launch queue: `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL`;
  backup secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, `restore-drill`); lawyer review of 13
  `[pendiente de revisión legal]` items; friends' agreements; named professional reviewers
  (Consultoría first, then IB, Big Law, IA/DS); trademark search (D6); Resend `ALERTS_LIVE=true`;
  flip `NEXT_PUBLIC_INDEXABLE=true` in Feb 2027.

## Gotchas

- `src/lib/design/punctuation.test.ts` forbids em dashes and middle dots (`·`) in `src/` & `content/`.
- Before pushing: `npm run verify`; after: check `gh pr checks` / `gh run list --limit 3`.
