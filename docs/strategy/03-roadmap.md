# 03. Roadmap: phases, gates and controlled rollout

Legend and sources: `sources.md`. Builds on the phases in `docs/design/product-map-neon.md` §8
(0 hygiene, 1 skeleton, 2 core value, 3 low-risk community, 4 interactive community). Phases 0
and 1 are done (PROGRESS, 2026-12-02).

## Bottom line

- **[R]** Stop widening; start deepening. The skeleton is complete; the next six months are about
  **one excellent guide, trust, legal readiness and first users**, not new pillars.
- **[R]** Every phase has an exit criterion you can check. Do not start the next phase's build
  until the current gate passes; it is fine to prepare (briefs, content) in parallel.

## 1. Phases

| Phase (Neon map)                                | Dates (target)                   | Objective                                                | Main deliverables                                                                                                                                                                                                  | Success metrics [E]                                                  | Gate to pass                                                                                       |
| ----------------------------------------------- | -------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| **A. Foundations for launch** (Neon 2, partial) | 2 Dec - 15 Dec 2026              | Make the product safe to show and cheap to run privately | New agent stack (brief 01); private repo with CI diet and scanners (02); backups (02); launch scope: `noindex` for outlines, logo wall fixed, open-source copy updated (03); friends' agreements; trademark search | CI under 3,000 min/month; first encrypted dump; 0 secrets in history | All five briefs merged; staging project exists                                                     |
| **B. Private beta** (Neon 2)                    | 16 Dec 2026 - 7 Feb 2027         | Learn and earn trust                                     | Consultoría claims ledger and chapters rewritten (05 + friends); 3 named reviewers; legal texts final (04); beta via invite list; AI labels                                                                        | 40 testers, 15 interviews, 3 reviewers, 0 P0 bugs                    | Consultoría 10/10 chapters reviewed; legal checklist (`05` §11) done; lawyer/gestor questions sent |
| **C. Public launch** (Neon 2)                   | 8 Feb - 31 Mar 2027              | Index, first organic users, clubs                        | `noindex` off for reviewed pages; Search Console; newsletter + WhatsApp channel; club toolkit v1; server-side counters; alerts live with spread sending                                                            | 3,000 visitors/month, 300 accounts, 400 subscribers, 5 clubs         | Retention signal: 30 % of accounts active again within 30 days                                     |
| **D. Depth and low-risk community** (Neon 2-3)  | Apr - Jul 2027                   | Second and third guides; clubs and events directory      | Entrevistas de caso + CV guides; IB and Big Law reviewed; `/comunidad/asociaciones`; `submissions` inbox + thin `/admin`; employer pilots                                                                          | 6,000 visitors/month, 800 accounts, 8 clubs, 3 employer pilots       | One employer commits to pay in September; DPIA for community written                               |
| **E. First revenue** (new)                      | Aug - Nov 2027                   | Cover costs                                              | Featured events and newsletter slot; editorial policy page; sole-trader registration; Vercel Pro, Supabase Pro; invoicing app                                                                                      | EUR 3,000-10,000 season revenue; 12-15k visitors/month               | Revenue ≥ running costs + sole-trader fees for two consecutive months                              |
| **F. Interactive community** (Neon 4)           | From Dec 2027 (after the season) | Q&A (read 16+, post 18+) and peer practice (18+)         | Moderation tools, DSA mechanisms, nonce CSP for community routes, rate limits                                                                                                                                      | 5 % of accounts post monthly; median report handled < 48 h           | Full DPIA; lawyer review of community terms                                                        |

Other industries (data science, IA, PE, emprendimiento) move from outline to reviewed in the
order in `07` §7, in parallel to D-F, each needing its own reviewers.

## 2. Controlled rollout

| Mechanism     | How                                                                                                                               | Used for                                   |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Staging       | Second Supabase project + Vercel preview deployments (`04` §2)                                                                    | Every PR that touches data or auth         |
| Feature flags | `feature_flags` table + build-time env flags (`09` §6); default off                                                               | Alerts sending, sponsored items, community |
| Closed beta   | Invite codes (hashed in the DB, single-use) or an allowlist of emails in staging; production stays `noindex` until phase C        | Phase B                                    |
| Dark launches | Ship code behind a flag, enable for Pablo's account only, then for beta accounts                                                  | Community, admin                           |
| Kill switches | `ALERTS_LIVE` (exists), one flag per risky feature, documented in the incident runbook                                            | Incidents                                  |
| Rollback      | Vercel instant rollback to the previous deployment; migrations are expand/contract so code rollback never needs a schema rollback | Any bad deploy                             |

## 3. Measuring value without watching anyone

North-star metric **[R]**: **weekly active "doers"**: accounts that saved a posting, updated an
application, or had an active alert in the last 7 days. It is a database count (no tracking) and
it measures real use, not page views.

Supporting metrics, all aggregate (`04` §6, `13` §6): monthly visitors per route group; accounts;
alert and newsletter subscribers; partner clubs; reviewed chapters; median time to fix a reported
error; Search Console impressions for the 20 target queries; qualitative interviews per month.

## 4. What we will not build in the next six months

- New pillars or tools (the skeleton is enough).
- Mobile redesign beyond the 375 px guarantee (parked by Pablo; revisit after launch data).
- Community Q&A and peer practice (phase F).
- Any AI feature that needs Path's own key.
- Rust engine work that is not needed by a phase deliverable.
