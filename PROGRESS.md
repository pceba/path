# PROGRESS

Last updated: 2026-12-26 (UI hierarchy batch 1: industry chapters)

## Current step

Branch `ws-ui/guide-hierarchy` (579/579 unit tests, typecheck/lint/format/build/bundle-budget/WASM/E2E green):

- **Guide chapter visual hierarchy (batch 1, items 1, 2, 3, 4, 7):**
  - Unified left index (`SectionNav` + nested `GuideToc` scroll-spy) replacing the competing left + right rails on `/industrias/[slug]/[seccion]`.
  - Compact photo-free chapter header (`GuideHero variant="section"` + quiet `CopyLink`) so the first section starts above the fold on 1440/1280 and much earlier at 375 px.
  - Clear surface separation: crisp `--color-surface` reading sheet over `--color-bg` stone paper, quieter left navigation.
  - Scoped study typography (`GuideArticleBody`, `article.module.css`): highlighted «En 30 segundos» takeaway card, numbered `h2` sections, Newsreader `h3`, tuned list rhythm, accessible wrapped `<pre>`.
  - Single chapter end (`ChapterEnd` + `NextStepBand` suppression on chapters): one prominent next card, quiet previous link, compact related grid, and grouped editorial colophon.
- **Prior Wave 2 (`main` at `d69227a`):** 7/7 live industries, E25 `.ics` export, E27-E29 sponsorships/Reto Path, CLS/WCAG 2.2 AA audit.

## Next task

1. **UI hierarchy batch 2 (remaining 5 items):** discreet in-text citations (`Cite` hover/focus + toggle), scannable comparison layouts replacing closed accordions in guides, industry hub progress/phase grouping (localStorage, zero tracking), single compact mobile guide bar + sheet, and home page visual polish/CTA focus.
2. Optional cleanup: remove unused `src/components/guide/PagerCards.tsx` and `.pager*` CSS after batch 1 merges.
3. Optional technical polish: fold Dependabot `#35` (`thiserror` `2.0.21 -> 2.0.23`, needs WASM stamp rebuild); apply `20261226090000_sponsorships.sql` before enabling sponsorships.

## Human-only launch queue (Feb 2027)

- Set `NEXT_PUBLIC_CONTROLLER_*` + `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel and configure backup
  secrets (`SUPABASE_DB_URL`, `AGE_RECIPIENT`, run `restore-drill`).
- Lawyer review of 13 `[pendiente de revisión legal]` items, friends' agreements, trademark search
  (D6), and named professional reviewers (Consultoría first, then IB, Big Law, IA, DS, PE, Startup).
- Enable Resend `ALERTS_LIVE=true`, run `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict`
  (7/7 green), then flip `NEXT_PUBLIC_INDEXABLE=true`.
