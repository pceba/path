# Handover nav1 A (account, data, alerts)

**Changed.** `study_year` dropped in `supabase/migrations/20261201120000_drop_study_year.sql`; field
removed from `/cuenta`, `/cuenta/bienvenida`, actions, seed, `rls.test.ts` (+ a "column is gone" test).
`/cuenta` lost WeekCard. Signed-in «Añadir a candidaturas» uses the new `addPostingApplication`
(`src/lib/tracker/actions.ts`): saves to `applications`, dedupes by URL, falls back to the local
board if the session lapsed; signed out unchanged. Weekly digest: `alerts.yml` works on Mondays UTC
(manual dispatch always runs); the crate already sends only when something new matches. «Diario»
removed from baja, `/cuenta/alertas`, `/cuenta`, `emails/README.md`. `ALERTS_LIVE` untouched.
**Routes added:** `/alertas` (public), `/cuenta/practica` (outline, 18+ gate, no backend). None moved.

**Requests (files I do not own).**

- `crates/cw-alerts/src/render.rs` ~l.76 and ~79: «resumen diario» → «resumen semanal»; doc lines in
  `lib.rs`, `main.rs`; ADR-005 in `docs/decisions.md`. Crate tests may assert the string.
- R: add `/alertas` to the `e2e/a11y.spec.ts` list (axe clean at 1280 and 375 by hand).
- R/N: with `/semana`, delete `src/components/week/WeekCard.tsx` (now unused) and `e2e/semana.spec.ts`.

**Gap.** `saved_items` is never written: no «Guardar oferta» exists, only «Añadir a candidaturas».
It fits (`kind='posting'`, `ref` = URL) once a save button is designed.

**Checks.** typecheck, lint, format, vitest 394 pass (new `posting-action.test.ts`), build, Playwright
on 5250 (account, alertas, ofertas, candidaturas, candidaturas-v2: 55 pass). **Not run:** the migration,
`rls.test.*` and `a11y-signed-in.spec.ts` (3 tests added): no Docker. Watch CI `supabase-rls`.
**Ask Pablo:** is Monday right? Keep «Los envíos aún están en pruebas» on `/alertas` until live?
