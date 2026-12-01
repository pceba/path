# 15. The first 90 days (2 December 2026 - early March 2027)

Week by week for four weeks, then by fortnight. Owners: **Pablo**; **F-content** (friend(s)
writing consulting guides); **F-social** (friend running social media); **Agents** (with the
model per `14`). Hours assumed: 8-10 a week in term, ~20 over Christmas, ~4 during January exams.
Brief numbers refer to `17-agent-briefs/`. Decisions `D#` are in `16-open-decisions.md`.

## Week 1 · 2-8 Dec: decide and set up

| Owner                              | Deliverable                                                                                 | Done when                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Pablo                              | Read `00` and `16`; decide **D1, D2, D4, D5** (urgent)                                      | Answers written under each decision                                                  |
| Pablo                              | Check your Google plan in `agy` (`/usage`); prepay EUR 10 at DeepSeek with no auto top-up   | Plan and models noted in `PROGRESS.md`                                               |
| Pablo                              | Trademark search ("path", classes 9, 35, 41, 42) in TMview and OEPM; reserve social handles | `docs/legal/trademark-search.md` with results (private)                              |
| Pablo                              | Collaboration agreement (one page, `08` §4) sent to each friend                             | Each friend replied "agreed" in writing                                              |
| Pablo                              | Staging Supabase project (EU); GitHub Pro via Student Pack confirmed                        | Staging keys in Vercel preview env; plan shows Pro                                   |
| Pablo                              | Old queue: Resend domain verified, Supabase email templates, `www` → apex                   | Items removed from `PROGRESS.md`                                                     |
| Agents (`agy` + OpenCode/DeepSeek) | **Brief 01** agent workspace                                                                | `new-task.ps1` creates a worktree; ownership and deps checks fail on a bad test diff |

## Week 2 · 9-15 Dec: private, cheap, safe

| Owner     | Deliverable                                                                                             | Done when                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Agents    | **Brief 02** CI diet, scanners, backups                                                                 | Docs-only change runs under 2 min of CI; gitleaks history scan clean; first encrypted dump exists          |
| Pablo     | Switch the repo to private (after brief 02 is merged)                                                   | Repo private; CI green; Vercel still deploys                                                               |
| Agents    | **Brief 03** launch scope and trust                                                                     | Sitemap lists only reviewed pages; logo wall replaced; footer and `/contribuir` copy fixed; AI labels live |
| F-content | 10-15 student questions per consulting chapter                                                          | `docs/research/consultoria/questions.md` merged                                                            |
| F-social  | Handles reserved; 9 draft posts in the three formats (`13` §2)                                          | Drafts in a shared folder, approved by Pablo                                                               |
| Pablo     | Book a free legal-clinic or incubator session and a gestor call; send the questions (`05` §12, `08` §7) | Dates in the calendar                                                                                      |

## Week 3 · 16-22 Dec: beta opens, research runs

| Owner            | Deliverable                                                            | Done when                                                                         |
| ---------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Agents           | **Brief 05** consulting claims ledger (research, extraction, checker)  | 60+ claims, 100 % of quotes found verbatim by the script                          |
| Agents           | **Brief 04** legal texts for launch (needs D4)                         | No placeholders; processor list complete; accessibility statement; `security.txt` |
| Pablo + F-social | Beta invites: 40 people from friends' networks and 2 clubs             | 15 testers signed in on production (still `noindex`)                              |
| Pablo            | Reviewer outreach: 8 contacts via friends and alumni (`13` §7 message) | 3 reviewers said yes                                                              |

## Week 4 · 23-29 Dec (holidays, ~20 h): write

| Owner              | Deliverable                                                                  | Done when                                              |
| ------------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------ |
| F-content + Agents | Consultoría chapters 1-5 rewritten from the ledger in the template (`07` §4) | Checker: zero unsupported facts                        |
| Pablo              | 8 beta interviews (`13` §7 script)                                           | Notes in `docs/research/beta/interviews.md` (no names) |
| Agents (`agy`)     | Write briefs 06 (server-side counters) and 07 (alerts spread over weekdays)  | Briefs committed on `main`                             |
| F-social           | Bank of 12 posts for February                                                | Approved by Pablo                                      |

## Fortnight 1 · 30 Dec - 12 Jan: finish the guide

| Owner              | Deliverable                                                 | Done when                                              |
| ------------------ | ----------------------------------------------------------- | ------------------------------------------------------ |
| F-content + Agents | Chapters 6-10 + exercise; «Entrevistas de caso» guide draft | Checker clean                                          |
| Reviewers          | Review chapters 1-5                                         | Written OKs in `docs/content/reviews/`                 |
| Agents             | Briefs 06 and 07 implemented; alerts live on staging        | Specs green; dry run shows spread across five weekdays |
| Pablo              | Legal and gestor sessions held                              | Answers recorded; D-items updated                      |

## Fortnight 2 · 13-26 Jan (exams, ~4 h a week): keep it moving with little time

| Owner     | Deliverable                             | Done when                                  |
| --------- | --------------------------------------- | ------------------------------------------ |
| Reviewers | Review chapters 6-10                    | Written OKs                                |
| Agents    | Small bug-fix briefs from beta feedback | Each merged with CI green                  |
| Pablo     | Approvals only (30 min, twice a week)   | No brief waits more than 4 days for review |
| F-social  | Schedule February posts                 | Scheduled                                  |

## Fortnight 3 · 27 Jan - 9 Feb: launch readiness

| Owner    | Deliverable                                                                                                                                    | Done when                                                      |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Pablo    | Launch go/no-go checklist: legal (`05` §11), security (`06` §1 launch rows), content (consultoría 10/10 reviewed), backups tested, alerts live | Every line ticked in `docs/ops/launch-checklist.md`            |
| Pablo    | Trademark filing, class 41 (if search clean and D6 approved)                                                                                   | Application number                                             |
| Agents   | Technical SEO (structured data, canonical, Search Console verification file), newsletter issue #0                                              | Lighthouse SEO 100 on hub pages; issue #0 sent to beta testers |
| F-social | Club toolkit v1; 5 clubs approached                                                                                                            | 3 clubs agreed to share on launch day                          |

## Fortnight 4 · 10-23 Feb: public launch on 15 February

| Owner    | Deliverable                                                                | Done when                                  |
| -------- | -------------------------------------------------------------------------- | ------------------------------------------ |
| Pablo    | `noindex` off for reviewed pages; sitemap submitted; LinkedIn announcement | Search Console shows the sitemap processed |
| F-social | 3 posts a week, WhatsApp channel open, clubs share                         | Posts live                                 |
| Agents   | Hotfix briefs as needed (same day for P0)                                  | No P0 open more than 24 h                  |
| Pablo    | Weekly newsletter from now on                                              | Issues #1 and #2 sent                      |

## Fortnight 5 · 24 Feb - 9 Mar: first read of the numbers

| Owner | Deliverable                                                                                        | Done when                  |
| ----- | -------------------------------------------------------------------------------------------------- | -------------------------- |
| Pablo | `docs/metrics/2027-02.md` (aggregate numbers, against `13` §3 targets)                             | Committed                  |
| Pablo | 5 interviews with new users; IB reviewers recruited (3)                                            | Notes; reviewers confirmed |
| `agy` | Plan phase D batch (Entrevistas de caso publish, CV guide, IB review pass, asociaciones directory) | Briefs on `main`           |
| Pablo | Rewrite `PROGRESS.md`; decide whether the targets need resetting                                   | Committed                  |

## What can slip, and what cannot

- **Cannot slip**: legal identity and texts, backups, the private-repo CI diet (minutes run out),
  consultoría reviewed before indexing.
- **Can slip** by two weeks without harm: the launch date itself (1 March is still fine for spring
  programmes), newsletter, the «Entrevistas de caso» guide, trademark filing.
