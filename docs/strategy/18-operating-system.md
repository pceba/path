# 18. Operating system: fewer decisions for Pablo

Goal: Pablo spends his hours on what only he can do (reviewers, clubs, employers, legal, money)
and makes **one batch of decisions a week**. Everything else is decided by rules written here, by
the backlog order in `19-backlog.md`, or by the orchestrator agent within those rules.

## 1. Defaults that apply on their own

1. **Silence means the recommendation.** Every decision in `16-open-decisions.md` adopts its
   recommended option on its deadline unless Pablo has written something else under "Decision".
   The orchestrator then records it in `docs/decisions.md` and unblocks the briefs that waited.
2. **Briefs pick themselves.** The orchestrator always launches the highest-ranked item in
   `19-backlog.md` whose dependencies are met and whose decisions are adopted, with at most two
   workers at a time.
3. **Ship and fix.** Work that passes all gates (`14` §4) and the review checklist merges and
   deploys without waiting for Pablo, except the categories in §2 "Pablo decides".
4. **When in doubt, the cheaper and more reversible option wins**, and the doubt goes in the
   weekly digest instead of blocking work.

## 2. Decision rights

| Who                           | Decides                                                                                                                                                                                                                                          | How Pablo hears about it                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| **Worker agent**              | Implementation inside its owned files; test design; refactors that keep behaviour; UI microcopy that follows the copy rules in §3 and reuses existing wording                                                                                    | Handover                                     |
| **Orchestrator agent**        | Order within the backlog; splitting or merging briefs; Dependabot patch/minor upgrades; CI tuning inside the minute budget; quarantining a flaky test for up to 7 days; small copy fixes; adopting defaults on their deadline (§1)               | Weekly digest (`docs/ops/digest/YYYY-WW.md`) |
| **Pablo, in the weekly slot** | Anything that costs money; new dependency or external service; destructive migrations; legal texts; publishing a person's name (reviewers, testimonials); partnerships, deals and prices; changes to the hard rules; home page and brand visuals | Monday inbox (15 minutes)                    |
| **Pablo, immediately**        | Suspected data breach (72-hour AEPD clock), legal or authority notice, outage over 2 hours, a report about a minor at risk, anything involving money already received                                                                            | Email from the alert, or a message           |
| **No one**                    | The red lines: selling data or CVs, candidate ranking for employers, sponsored placement inside guides or rankings, invented facts or dates, scraping, tracking without consent                                                                  | n/a                                          |

## 3. Engineering standards (decided once, so nobody asks)

| Topic         | Standard                                                                                                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stack         | Frozen: Next.js 16 App Router, TypeScript strict, MDX, plain CSS with `tokens.css`, Supabase, Rust engine. No UI kits, no Tailwind, no ORM, no state library, no CMS |
| Rendering     | Server components by default; static wherever possible; client components only for interaction; mutations through server actions                                     |
| Data          | Placement rule in `04` §3; every table with RLS, pgTAP tests and an export/delete entry; migrations expand-then-contract; no service role in the web app             |
| Features      | Behind a flag (default off) when they touch users' data, email or money (`09` §6)                                                                                    |
| Tests         | Each feature ships unit tests, a Playwright spec (desktop + 375 px) and an axe pass; a bug fix ships the test that would have caught it                              |
| Performance   | The bundle budget script is a hard gate; pages stay static; no new client library above 20 kB without Pablo                                                          |
| Accessibility | WCAG 2.2 AA, keyboard, 44 px targets, reduced motion, visible pause control for moving content                                                                       |
| Copy          | Spanish, tú, short, no hype, no em dashes or middle dots in UI text, names from the naming table (`docs/design/product-map-neon.md` §6), numbers with sources        |
| Design        | Identity v8 is closed; new screens reuse `src/components/ui` primitives and existing page patterns; Pablo reviews visuals only for the home and landing pages        |
| Upgrades      | Framework majors 30 days after release, in their own brief, never in exam or launch weeks                                                                            |
| Mobile        | 375 px guarantee only (no redesign) until launch data says otherwise                                                                                                 |

## 4. Triggers: when X happens, do Y (no meeting needed)

| Trigger                                                     | Automatic action                                                                                                   | Owner                               |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| A decision reaches its deadline without an answer           | Adopt the recommendation (§1)                                                                                      | Orchestrator                        |
| CI minutes pass 70 % of the month's allowance before day 20 | Lighthouse to weekly; e2e only on `main`; report in the digest                                                     | Orchestrator                        |
| 80 alert subscribers                                        | Make sure brief 07 (weekday spread) is merged; at 300, Pablo approves Resend Pro                                   | Orchestrator → Pablo                |
| First signed sponsorship or invoice                         | Vercel Pro, Supabase Pro, sole-trader registration with the gestor, editorial policy page live, footer copy change | Pablo (one checklist, `20` §7)      |
| 500 accounts                                                | Supabase Pro even without revenue (backups)                                                                        | Pablo                               |
| A chapter passes its `next_review` date                     | «Pendiente de revisión» shows automatically; the weekly data round queues it                                       | Agent                               |
| A reader reports an error                                   | Answer within 72 h, fix or explain within 7 days, log in `docs/content/corrections.md`                             | Agent drafts, Pablo sends           |
| A source URL breaks                                         | Fix within 7 days or mark the claim unverified                                                                     | Agent                               |
| Dependabot security alert (high or critical)                | Patch brief the same week                                                                                          | Orchestrator                        |
| Uptime alert longer than 2 hours                            | Runbook (`06` §6), message to Pablo                                                                                | Pablo                               |
| A guide gets its third named reviewer                       | Add it to `INDEXED_INDUSTRIES` (indexing)                                                                          | Orchestrator                        |
| End of March, June, September, December                     | Quarterly review against `03` gates and `20` targets; rewrite `15` for the next 90 days                            | Orchestrator drafts, Pablo approves |

## 5. Cadence

- **Monday, 15 minutes (Pablo)**: read the digest; answer the open items in `16`; approve or veto
  anything in "Pablo decides". Nothing else needs Pablo during the week.
- **Each work session**: the session routine in `14` §2.
- **Monthly (orchestrator, 1 hour)**: metrics file, agent scorecard, restore drill, cost check,
  next month's briefs.
- **Quarterly (Pablo + orchestrator, 1 hour)**: phase gate, targets, rewrite of the 90-day plan.

## 6. The weekly digest (template)

```markdown
# Digest YYYY-WW

- Shipped: <briefs merged, with one line each>
- Defaults adopted: <D# → option>
- Needs Pablo (max 5, each with a recommended answer):
  1. <question> → recommended: <answer> (adopted on <date> if no reply)
- Metrics: visitors, accounts, active alerts, subscribers, clubs, reviewed chapters (vs targets)
- Risks or incidents: <none / short>
- Next week: <briefs queued>
```
