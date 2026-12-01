# 12. Services we are forgetting

Legend and sources: `sources.md`. Ideas that fit the brand (sourced, Spain-first, privacy by
design, free core). Ordered by value for effort. "Money" means a plausible revenue line, not a
promise.

## Shortlist (do these first)

| #   | Service                                                                                                                                            | Who it helps, when                              | Needs                                                              | Risk                                                        | Money                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------- | ---------------------------------------- |
| 1   | **«Avísame cuando abra»** per programme (calendar alerts, planned F7)                                                                              | Any student, months before a window opens       | Alerts pipeline (exists), programme data with sources              | Wrong date = trust loss: only cited windows, never inferred | Indirect (retention); sponsor slot later |
| 2   | **Path Semanal**: weekly newsletter with windows that open, events, one guide highlight                                                            | Everyone, weekly habit                          | Opt-in list, sending budget (`10`), 1 h/week with an agent draft   | Email deliverability; LSSI consent                          | Sponsor slot (`11`)                      |
| 3   | **Club toolkit**: free kit for student associations (event templates, how to run a case night, sponsor deck template, Path widgets for their site) | Club boards, every September                    | Templates, a club page on Path                                     | Low                                                         | Indirect: distribution; sponsored events |
| 4   | **Diversity and access programmes directory** (women's boot camps, scholarships, first-generation programmes), each cited                          | Students with less network, all year            | Research per programme, cited                                      | Low                                                         | Sponsor-friendly (labelled)              |
| 5   | **Interview debriefs**: structured, anonymous "how my process went" reports (18+, moderated, no named interviewers)                                | Students before a specific process              | Form, moderation, k-anonymity (publish only when 3+ reports exist) | Defamation, confidentiality clauses, fake reports           | Indirect; strong SEO and moat            |
| 6   | **CV examples bank**: real, anonymised, consented CVs that got interviews (18+), with annotations                                                  | Students writing their first CV for an industry | Consent flow, anonymisation review, storage                        | Personal data; must strip everything identifying            | Possible paid pack later                 |

## More ideas (evaluate after launch)

| Service                                                                                                  | Who / when                                           | Needs                                     | Risk                                                          | Money                       |
| -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------- | ------------------------------------------------------------- | --------------------------- |
| Case and modelling practice in the browser (WASM scoring of market sizing, a mini LBO, Excel-like tasks) | Consulting/IB/PE candidates, weeks before interviews | Engine work (Rust exists), content        | Effort                                                        | Possible premium pack       |
| Peer mock interviews (planned, 18+)                                                                      | Candidates with interviews soon                      | Matching, scheduling, reports, moderation | Contact between adults; no-shows; safety                      | Could lead to paid sessions |
| Live AMAs with professionals (public, recorded as text)                                                  | Everyone; good for reviewer relationships            | Moderation, a simple event format         | Low                                                           | Sponsor-friendly            |
| Glossary of finance, consulting and legal terms in Spanish                                               | First-years; strong search demand                    | Cited definitions                         | Low                                                           | Indirect (SEO)              |
| Offer comparison and negotiation guide (pay from cited studies, benefits, location)                      | Students with an offer                               | Studies, careful wording                  | Pay data accuracy                                             | Indirect                    |
| "Londres desde España" guides (labelled contrast)                                                        | Students aiming at London IB/consulting              | Sources from UK firms, visas              | Scope creep                                                   | Indirect                    |
| Rejection and burnout support content (with professional sources)                                        | Everyone after a rejection                           | Psychologist review                       | Sensitive; must not give clinical advice                      | None                        |
| University ecosystem pages (clubs, open communities, events per campus; RUCT list, alphabetical)         | New students                                         | Club submissions, verification            | Seen as ranking universities: keep alphabetical, no judgement | Indirect                    |
| Accessibility-first CV template (screen-reader friendly, ATS-friendly)                                   | Students with disabilities, everyone                 | Template work                             | Low                                                           | None                        |
| Employer "process transparency" badge (firm publishes its process and timeline on Path, verified)        | Students; employers that want trust                  | Verification workflow                     | Looks pay-to-play: free and editorial only                    | Possible later              |

## What not to build

- Employer reviews or ratings ("Glassdoor for juniors"): defamation and moderation load, and it
  burns the employer relationships the business depends on.
- A job board with paid postings ranked by money: it would replace "official sources" with
  "whoever paid".
- Anything that sends students' CVs or profiles to employers (`05`, red line).
- A chatbot that answers career questions in Path's name: it would invent dates.
