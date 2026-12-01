# 00. Executive summary: from project to product

Written 2026-12-02 (Claude Opus 5.5) after reading the repo and researching market, law,
providers and AI tooling. Legend: **[F]** fact with source (`sources.md`), **[E]** estimate,
**[R]** recommendation, **[?]** validate. Not legal, tax or investment advice.

## The business thesis

Path is the free, Spanish, Spain-first guide to entering demanding industries (consulting,
banking, Big Law, PE, data, AI, founding), where **every fact has a source and a date** and
professionals review what students read. Students use it free; **employers and organisations
pay** for labelled, contextual visibility (featured events and programmes, newsletter slots,
sponsored case competitions), never for influence over the guides. This is the employer-funded
model of Bright Network and Forage [S30][S31], at Spanish scale, with privacy as a reason to trust.

**Honest size** **[E]**: a core audience of 40,000-90,000 students a year in Spain (`01`); a
sustainable side business covering costs in the 2027-28 season (EUR 3,000-10,000), not a salary
before 2028, and not a venture-scale company on students alone. That matches your choice of a
sustainable own business.

## Value proposition

- **For students**: how each process really works in Spain, with sources and dates; prep tools
  (question bank, exercises, AI practice with your own key); official postings, calendar, alerts
  and a tracker in one place; your CV never leaves your device.
- **For clubs**: a free toolkit and a page that outlives each year's board.
- **For employers** (from autumn 2027): reach motivated students in their industry, cheaper than a
  job-fair stand (EUR 550-2,950 + VAT [S28]), with clear labels.

## What the repo tells us (and where it differs from the brief)

- The product is **six days old** (first commit 2026-11-27, 593 commits) and broad: four pillars,
  seven industries, many tools [S48].
- "Three complete guides" is generous: about 1,650-2,600 words each over ten chapters, all
  reviewed by `founder`; four industries are outlines [S48].
- Legal texts in production still have `{{CONTROLLER_NAME}}` placeholders and say "sin ánimo de
  lucro"; GitHub (which reads user emails in the alerts job) is missing as a processor [S49].
- 38 real firm logos on the home; the footer says «código abierto»; `/contribuir` depends on
  public GitHub issues: all three change with your decisions [S49].
- Security and privacy engineering is unusually good for the stage (RLS tests, CSP, BYOK tests).

## The five decisions that matter most (details in `16`)

1. **D1 Focus**: launch with **consultoría** reviewed and indexed; other industries visible but
   `noindex` until each has named reviewers. _Urgent._
2. **D5 + D2 Friends and content**: friends as volunteer collaborators with a written IP licence
   and credit, no equity for now; new content under **CC BY-NC-SA** with a contributor licence.
   _Urgent: before they write._
3. **D4 Legal identity**: launch as a natural person with real name and NIF in the legal notice;
   register as sole trader only when signed revenue justifies EUR 88.64/month [S42]. _Urgent: by
   15 Dec._
4. **D7/D8 First fixed costs**: at the first sponsorship, Vercel Pro (Hobby forbids commercial
   use [S1]) and Supabase Pro (backups) ≈ EUR 40-45/month. Plan for it now.
5. **D6 Name**: "Path" is generic; search the trademark registers this week and file class 41
   (≈ EUR 130-150 [S44] **[?]**) only if clean; otherwise rename before spending on brand.

## The plan on one page

| When                    | Goal                                   | Key deliverables                                                                                                                                                                 | Gate                                         |
| ----------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| **This week** (2-8 Dec) | Decide and set up                      | D1, D2, D4, D5, D9 answered; trademark search; friends' agreements; staging project; agent workspace (brief 01)                                                                  | Briefs 02-05 can start                       |
| **December**            | Private, safe, focused                 | Private repo with CI diet and scanners, encrypted backups (02); launch scope and trust fixes (03); legal texts (04); consulting claims ledger (05); private beta with 40 testers | Consultoría research done; beta running      |
| **January**             | One excellent guide                    | Consultoría rewritten and reviewed by 3 named professionals; «Entrevistas de caso»; alerts live with spread sending; lawyer and gestor sessions                                  | Launch checklist green                       |
| **15 February**         | Public launch                          | `noindex` off for reviewed pages; clubs; newsletter; faceless social 3x a week                                                                                                   | 3,000 visitors/month and 5 clubs by 31 March |
| **Spring 2027**         | Depth and first employer conversations | IB and Big Law reviewed; CV guide; clubs directory; submissions inbox; 3 free employer pilots                                                                                    | One employer commits for September           |
| **Autumn 2027**         | First revenue                          | Featured events, newsletter slot, case competition; sole trader; Vercel and Supabase Pro                                                                                         | Revenue ≥ running costs + fees               |
| **Dec 2027+**           | Interactive community                  | Q&A (post 18+), peer practice (18+) with DSA tools and full DPIA                                                                                                                 | Lawyer review                                |

Development runs on **Antigravity CLI (your Google AI Pro) as orchestrator and reviewer, OpenCode

- DeepSeek as workers, EUR 5-10 a month on top** (`14`): Gemini CLI no longer serves AI Pro
  accounts [S10].

## Biggest risks

| Risk                                                                         | Mitigation                                                                                    |
| ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Spreading 8-10 hours a week across seven industries and many tools           | D1: one guide excellent; "what we will not build" list (`03` §4)                              |
| Chatbots answer "good enough" for free                                       | Compete on verified dates, named reviewers, calendar, alerts, clubs (`02`)                    |
| Launching with incomplete legal texts                                        | Brief 04 + lawyer session before 15 Feb (`05` §11)                                            |
| Running out of CI minutes or breaking Vercel's terms when commercial         | CI diet before going private (brief 02); Vercel Pro at first revenue (`10`)                   |
| Agents with too much access (secrets, prompt injection, private code abroad) | Staging-only credentials, deny-lists, second-model review, data boundaries (`06` §5, `14` §6) |
| A faceless brand grows slowly on TikTok/Instagram                            | Clubs first; data-led formats; student voices; newsletter as owned channel (`13`)             |
| Fewer junior seats as firms automate [S26]                                   | Cover AI/data tracks; content on how junior roles change; employer side more selective        |
| Friends' contributions without paperwork                                     | One-page agreements this week (`08` §4)                                                       |

## Where to read next

`16-open-decisions.md` (decide, or let the defaults apply), `18-operating-system.md` (who decides
what, triggers), `19-backlog.md` (what gets built next), `20-commercial-playbook.md` (how Path
makes money), `15-90-day-plan.md` (this quarter), `17-agent-briefs/` (launch). Block documents
`01`-`14` as needed. Sources and access dates: `sources.md`.
