# 19. Backlog for the next twelve months

The orchestrator takes the **first item whose dependencies are done and whose decisions are
adopted** (`18` §1), two at a time at most. Order already encodes priority: commercial impact on
the September 2027 season first, then risk, then everything else. Pablo only re-orders it at the
quarterly review.

Lever: **A** acquisition, **Act** activation, **R** retention, **$** revenue, **T** trust and
risk, **E** enabler. Effort: S (one worker session), M (2-4), L (more, split into briefs).
"Brief" says where the contract is or who writes it.

## Phase A · December 2026: foundations

| ID  | Item                                                                          | Lever | Effort | Depends           | Brief   |
| --- | ----------------------------------------------------------------------------- | ----- | ------ | ----------------- | ------- |
| E01 | Agent workspace (worktrees, ownership and deps guards, INDEX, templates)      | E     | S      | D9                | `17/01` |
| E02 | Private repo: CI diet, scanners, Dependabot, encrypted backups, restore drill | T     | M      | E01, D3           | `17/02` |
| E03 | Launch scope and trust (noindex outlines, logo wall, footer, AI labels)       | T     | M      | E01, D1, D12, D13 | `17/03` |
| E05 | Consulting claims ledger and checker                                          | T, A  | M      | E01, D2           | `17/05` |
| E04 | Legal texts for launch, accessibility statement, `security.txt`               | T     | M      | E03, D4           | `17/04` |
| E06 | Server-side aggregate counters                                                | E     | S      | E01, D10          | `17/06` |
| E07 | Alerts spread over weekdays, then live                                        | R     | S      | E01, D11          | `17/07` |

## Phase B · January 2027: one excellent guide

| ID  | Item                                                                                          | Lever | Effort | Depends      | Brief                                         |
| --- | --------------------------------------------------------------------------------------------- | ----- | ------ | ------------ | --------------------------------------------- |
| E08 | Consultoría v2: ten chapters rewritten from the ledger in the template (`07` §4)              | A, T  | L      | E05, friends | Content brief per chapter pair (orchestrator) |
| E09 | «Revisado por» box on chapters and a «Consejo editorial» page                                 | T     | S      | E08          | Orchestrator                                  |
| E10 | Technical SEO: canonical, `Article`/`BreadcrumbList` data, Search Console file, sitemap rules | A     | S      | E03          | Orchestrator                                  |
| E11 | Cross-industry guide «Entrevistas de caso»                                                    | A     | M      | E05 method   | Content brief                                 |
| E12 | «¿Has visto un error?» link on every chapter → contact address with the page prefilled        | T     | S      | D12          | Orchestrator                                  |
| E13 | Launch checklist script (placeholders, robots, sitemap, headers, AI labels, contact)          | T     | S      | E03, E04     | Orchestrator                                  |

## Phase C · February-March 2027: launch and habit

| ID  | Item                                                                                                                                 | Lever | Effort | Depends     | Brief        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------ | ----- | ------ | ----------- | ------------ |
| E14 | Newsletter «Path Semanal»: double opt-in, consent record, industry interests (self-declared), unsubscribe, archive page; sent weekly | R, $  | M      | E07, D11    | Orchestrator |
| E15 | Short links `/c/<slug>` with server-side counts (clubs and campaigns)                                                                | A     | S      | E06         | Orchestrator |
| E16 | «Avísame cuando abra» for programmes with cited windows (F7)                                                                         | R     | M      | E07         | Orchestrator |
| E17 | Clubs directory and club page (`/comunidad/asociaciones`), clubs added by PR from verified submissions                               | A     | M      | E12         | Orchestrator |
| E18 | Weekly data round: script that re-reads programme and event pages, reports changes for Pablo to approve                              | T     | M      | E05 tooling | Orchestrator |

## Phase D · April-July 2027: depth and employer readiness

| ID  | Item                                                                                            | Lever | Effort | Depends    | Brief        |
| --- | ----------------------------------------------------------------------------------------------- | ----- | ------ | ---------- | ------------ |
| E19 | `/empresas` page: what Path offers employers, editorial policy, live aggregate numbers, contact | $     | S      | E06, D14   | Orchestrator |
| E20 | «Patrocinado» component and placement slots on industry hubs, calendar and events (flag off)    | $     | M      | D14        | Orchestrator |
| E21 | Submissions inbox + thin `/admin` (submissions, flags, metrics), MFA and audit log (`09`)       | E, $  | L      | E17        | Orchestrator |
| E22 | Guide «CV y carta» with Spanish and English templates                                           | A     | M      | E05 method | Content      |
| E23 | Banca de inversión v2 with three reviewers                                                      | A     | L      | reviewers  | Content      |
| E24 | Big Law v2 with three reviewers                                                                 | A     | L      | reviewers  | Content      |
| E25 | Events radar: filters by industry and city, `.ics` per industry                                 | R     | M      | E18        | Orchestrator |
| E26 | Inactive-account deletion job (24 months) and notice emails                                     | T     | S      | E07        | Orchestrator |

## Phase E · August-November 2027: first revenue

| ID  | Item                                                                                         | Lever | Effort | Depends    | Brief        |
| --- | -------------------------------------------------------------------------------------------- | ----- | ------ | ---------- | ------------ |
| E27 | Sponsorships live: `sponsorships` table, admin screen, expiry, label checks in CI            | $     | M      | E20, E21   | Orchestrator |
| E28 | Newsletter sponsor slot                                                                      | $     | S      | E14, E27   | Orchestrator |
| E29 | «Reto Path» case competition page (organisers, rules, registration through the partner club) | $, A  | M      | E17        | Orchestrator |
| E30 | Commercial switch checklist: Vercel Pro, Supabase Pro, invoicing app, footer copy            | T     | S      | first deal | Pablo        |
| E31 | Data science and IA guides v2                                                                | A     | L      | reviewers  | Content      |

## Phase F · from December 2027: interactive community

| ID  | Item                                                                                           | Lever | Effort | Depends           |
| --- | ---------------------------------------------------------------------------------------------- | ----- | ------ | ----------------- |
| E32 | Q&A (read 16+, post 18+) with notice and action, statements of reasons, rate limits, nonce CSP | R     | L      | Full DPIA, lawyer |
| E33 | Peer practice (18+)                                                                            | R     | L      | E32               |
| E34 | Interview debriefs with publication only when 3+ reports exist                                 | A, R  | M      | E32               |
| E35 | Private equity and Emprendimiento guides                                                       | A     | L      | reviewers         |

## Parked (do not start without a quarterly decision)

Static search index (new dependency), error tracker (new vendor), paid human mock interviews,
university licences, Path-provided AI, mobile redesign, Latin America.

## How the order was chosen

1. **The September 2027 season pays for everything**: by then Path needs a reviewed consulting
   guide that ranks, an owned audience (newsletter and alerts), club distribution, an `/empresas`
   page with honest numbers, and placements ready behind a flag. Items that build those come
   first.
2. **Trust before reach**: legal texts, sources and reviewers precede indexing and promotion,
   because a public mistake costs more than a late launch.
3. **Enablers only when they unlock revenue** (`/admin` comes with the first submissions, not
   before).
