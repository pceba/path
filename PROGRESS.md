# PROGRESS

Last updated: 2026-11-29 (Claude Opus 5.5, orchestrator)

## Current step

Wave 4 (audit) merged on main except R2: 141 unit, 443 e2e green. Master plan
`docs/plan-next.md`; orchestrator prompt `docs/ORCHESTRATOR_PROMPT.md`. Briefs
`docs/briefs/w4_audit.md`, `docs/briefs/w5_u1_primitives.md`; reports in `docs/audit/`.

- R1 `docs/audit/ui.md` + 209 screenshots `docs/screenshots/v5/`: no P0; P1 `/encaje` overflow at
  375, three h1 sizes, `/calendario` repetition, empty `/ofertas` in prod, heavy phone pages.
- R3 `docs/audit/code.md`: flaky "proceso lists" fixed (hydration race), dead `PrevNext` + 13 CSS
  rules gone, First Load JS 152-166 kB per route, WASM only lazily (`/encaje`, `/ofertas` sort).
- R4 `docs/audit/facts.md`: big-law compare cell softened, mockup dates fictional/relative.
- R5 `docs/audit/a11y.md` + `e2e/a11y.spec.ts` (axe WCAG 2.2 AA, `@axe-core/playwright` dev
  dep approved by Pablo): no contrast failures; open states and signed-in pages not covered.
- R6 `docs/audit/security.md`: static CSP + headers, `e2e/security.spec.ts`, pgTAP RLS tests +
  CI job `supabase-rls` (never run locally, no Docker), GDPR export now includes alerts,
  migration `20261129090000_postings_revoke_writes.sql`.

CI job `supabase-rls` green on its first GitHub run; postings revoke migration applied to prod.

U1 merged (161 unit, 464 e2e): primitives in `src/components/ui/` (`PageHeader` hero/page/tool,
`Chip`, `FilterBar` + `useFilterParams` via `history.replaceState`, `Tag`, `Card` variants,
`EmptyState`, `Skeleton`, `StatBar`, `Progress`, `Segmented`, `Kbd`, `Tooltip`, `Sheet`),
gallery `/dev/ui`, `/encaje` overflow fixed. Handover `docs/handover/u1-primitives.md`.
Not migrated yet (feed U7): cards in compare, consulting firms/resources, tracker kanban,
account-ui, marketing (industry-card, bento, showcase); firms chips; announcement tag.

U2 + U4 merged (271 unit, 488 e2e): tokens 2.0 (fluid type, 4-pt space, elevation, z-index,
motion with reduced-motion collapse, `light-dark()` pairs, AA proofs in `contrast.test.ts` and
`docs/design/tokens.md`, literal sweep); seeded SVG covers per industry (`src/components/art/`),
19-icon set (`src/components/icons/`), `EmptyArt` illustrations, OG cards with art, `/dev/art`.
Handovers `docs/handover/u2-tokens.md`, `u4-art.md`. U4 leftovers: home OG has no art, OG dark
only, bento/library/header SVGs not on `Icon` yet.

## Next task

Track 0 done by Pablo on 2026-11-29 (Resend domain still verifying). Next: R2 live check
(brief `docs/briefs/w4_r2_live.md`) + wave 5 rest (U3, U5-U8).

## Open threads

- Pablo doing Track 0 (Supabase SMTP/URLs, Vercel env; Resend and domain later).
- Pending decisions: firm logos, domain, contact email for `/contribuir`.
- R6 leftovers: `/alertas/baja` GET has a side effect, rename `src/middleware.ts` → `proxy.ts`,
  `'unsafe-inline'` scripts (nonce would make pages dynamic), `SITE_URL` for `emailRedirectTo`.
- R4 requests: `/ofertas` "cada día" vs collector schedule; year-of-degree wording in
  `content/industrias/big-law/{proceso,empresas}.mdx` and Alantra row of `programas.yaml`.
- R3: `RecruitingCalendar` in `industries/consulting/GuideVisuals.tsx` has no importer (unsure).
- ~25 stale worktrees in `.claude/worktrees/` + merged `claude/*` branches: ask before removing.

## Gotchas

- Windows Rust: `cargo +stable-x86_64-pc-windows-gnu` with WinLibs `mingw64/bin` on PATH.
- `cargo test` regenerates `src/lib/generated/`; commit it. Rebuild WASM: `sh crates/cw-wasm/build.sh`.
- e2e reuses any server on :3000/:3100: kill orphan `next start` first, or run your own server
  and set `BASE_URL`. `rm -rf .next` after route moves. Fresh worktrees need `npm ci`.
- `format:check` covers `docs/` including JSON in `docs/screenshots/`: prettier new files.
- Migrations: `npx supabase db push --remote --yes`; additive only without asking.
- `/calendario` dates are null on purpose; never infer dates. Postings have titles only.
