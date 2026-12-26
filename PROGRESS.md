# PROGRESS

Last updated: 2026-12-26 (UI hierarchy Batch 2 complete: all 10 UI items implemented)

## Current step

Branch `ws-ui/study-and-home` (stacked on PR #37 `ws-ui/guide-hierarchy`; 607/607 unit tests, full Playwright E2E + bundle budget + WASM stamp green):

- **Batch 1 (PR #37, CI 10/10 green):** single unified left index on chapters, compact photo-free chapter header, `--color-surface` reading sheet over `--color-bg`, scoped study typography (`GuideArticleBody`), single `ChapterEnd` + `NextStepBand` suppression on chapters.
- **Batch 2 (remaining 5 UI items):**
  - **Item 5 (Discreet citations):** calmer muted `<Cite>` styling, floating hover/focus preview reading `#fuente-N`, and local `Ocultar/Mostrar citas` toggle (`CitationEnhancer`).
  - **Item 6 (Scannable comparisons):** open `StudyCards` & responsive `ComparisonTable` replacing closed `<Accordion>` panels in 6 non-exercise chapters + `consultoria/proceso`, preserving every claim and `<Cite>` (exercise accordions untouched).
  - **Item 8 (Industry hub dashboard):** tighter hub hero, browser-local reading progress (`path:guide-read`, `HubProgress`, `ChapterReadMarker`, zero tracking), per-chapter reading minutes, and study phases (_Entender el sector_ / _Prepararte y aplicar_ / _Anexos_).
  - **Item 9 (Mobile guide bar):** single sticky `MobileGuideBar` + bottom `Sheet` replacing stacked `<details>` disclosures below `60rem`.
  - **Item 10 (Home page polish):** calmer ~8 % dashed backdrop, single primary hero CTA, decluttered `HeroShowcase` (fits above 720 px at 1280×720), and alternating tonal section rhythm.

## Next task

1. Squash-merge PR #37 and Batch 2 PR once CI is green, then refresh visual baselines (`VISUAL=1 npx playwright test e2e/visual.spec.ts --update-snapshots`) for `home` and `guia-consultoria` if needed.
2. Optional cleanup: remove unused `src/components/guide/PagerCards.tsx` and `.pager*`/`.compactNavs` CSS.
3. Optional technical polish: fold Dependabot `#35` (`thiserror` `2.0.21 -> 2.0.23`, needs WASM stamp rebuild); apply `20261226090000_sponsorships.sql` before enabling sponsorships.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
