# PROGRESS

Last updated: 2026-12-02 (Claude Opus 5.5, strategy session: project → product)

## Current step

**Strategy set** in `docs/strategy/` (start at `00-executive-summary.md`; pushed, CI green).
**Repo cleanup** on branch `chore/repo-cleanup`: obsolete docs and 97 MB of screenshots, finished
briefs/handovers (archive note in `docs/briefs/README.md`), dead code, new `README.md`.

Pablo's answers (2026-12-02): sustainable own business, no investors; EUR 0-20/month on top of
Google AI Pro; friends help with social media and consulting guides; repo private, website free
to read; firms may pay if labelled and separate; faceless brand; public launch Jan-Feb 2027.
Hours not given: plan assumes 8-10 h/week, ~20 at Christmas, ~4 in January exams.

## Next task

Pablo decides **D1, D2, D4, D5, D9** in `docs/strategy/16-open-decisions.md` (this week), then
launches brief `17-agent-briefs/01-agent-workspace.md` (plan: `docs/strategy/15-90-day-plan.md`).

## Open threads

- Check your Google plan in `agy` (`/usage`: AI Pro or Plus) and GitHub Pro via Student Pack.
  Do not make the repo private before brief 02 (CI diet) is merged: Actions minutes run out.
- Pablo's queue: Resend Verified → `ALERTS_LIVE=true`; Supabase email templates; Vercel `www` → apex
  308; Adzuna secrets; trademark search; friends' agreements. Old worktrees unregistered (locked
  folders left in `.claude/worktrees/`: delete after a reboot). Unmerged branches to review: `fix/csp-wasm-soft-nav`, `claude/rs2-ib-pe-ab2aea`, `claude/nav0-c1-rls-*`.
- Still open (logo heading superseded by D13): relief start dot; second route; Emprendimiento
  photo; «startup» alone tags emprendimiento? Mobile parked (keep the 375 px guard).

## Gotchas

- Gemini CLI no longer serves AI Pro (use `agy`); Vercel Hobby is non-commercial only.
- Before pushing: `npm run verify`; after: CI, Vercel, live smoke. Vercel deploys even when CI is red.
  `supabase-rls` only runs in CI (no Docker here); it can fail on a runner port clash: rerun.
- After merging run `npx prettier --check .`; only one `next dev` per repo; `/dev/*` is 404 in prod.
- WASM stamp covers `config/{rules,lexicon,companies}.yaml` + crates; rebuild with
  `sh crates/cw-wasm/build.sh`. Windows Rust: `cargo +stable-x86_64-pc-windows-gnu`.
- `/calendario` dates are null on purpose; never infer dates. Postings have titles only.
