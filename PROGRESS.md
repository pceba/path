# PROGRESS

Last updated: 2026-12-02 (Claude Opus 5.5, strategy session: project → product)

## Current step

**Strategy set written** in `docs/strategy/` (00-17 + `sources.md`, one commit each, nothing pushed,
no app code changed). Start at `00-executive-summary.md`. Product state unchanged since `f7fc898`
(Emprendimiento engine, question bank, saved postings, events; CI and live smoke green).

Pablo's answers (2026-12-02): sustainable own business, no investors; EUR 0-20/month on top of
Google AI Pro; friends help with social media and consulting guides; repo private, website free
to read; firms may pay if labelled and separate; faceless brand; public launch Jan-Feb 2027.
Hours not given: plan assumes 8-10 h/week, ~20 at Christmas, ~4 in January exams.

## Next task

Pablo decides **D1, D2, D4, D5, D9** in `docs/strategy/16-open-decisions.md` (this week), then
launches brief `docs/strategy/17-agent-briefs/01-agent-workspace.md` with `agy` + OpenCode/DeepSeek.
Week-by-week plan: `docs/strategy/15-90-day-plan.md`.

## Open threads

- Checks before brief 01: which Google plan you have in `agy` (`/usage`: AI Pro or AI Plus);
  GitHub Pro via Student Pack (3,000 Actions minutes for the private repo).
- Do not switch the repo to private before brief 02 (CI diet) is merged: minutes run out.
- Pablo's queue: Resend Verified → `ALERTS_LIVE=true`; Supabase email templates; Vercel `www` → apex
  308; Adzuna secrets; delete `.claude/worktrees/` folders; trademark search; friends' agreements.
- Superseded by D13: the logo-wall heading question. Still open: start dot under the relief;
  second route branching; Emprendimiento home photo; «startup» alone tags emprendimiento?
- Mobile parked (keep the 375 px no-scroll guard). Untracked `*.log` files in the root are leftovers.

## Gotchas

- **Gemini CLI no longer serves Google AI Pro** (replaced by Antigravity CLI `agy`, 2026-06-18).
- **Vercel Hobby is non-commercial only**: Vercel Pro (or a move) the day money comes in.
- Before pushing: `npm run verify`; after: CI, Vercel, live smoke. Vercel deploys even when CI is red.
  `supabase-rls` only runs in CI (no Docker here); it can fail on a runner port clash: rerun.
- After merging session branches run `npx prettier --check .` (handovers often fail it).
- Only one `next dev` per repo; `/dev/*` is 404 in production.
- WASM stamp covers `config/{rules,lexicon,companies}.yaml` + crates; rebuild with
  `sh crates/cw-wasm/build.sh`. Windows Rust: `cargo +stable-x86_64-pc-windows-gnu`.
- `/calendario` dates are null on purpose; never infer dates. Postings have titles only.
