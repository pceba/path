# 07. Content system: researched, traceable, reviewed

Legend and sources: `sources.md`. Today: `docs/contributing-content.md`, per-industry `meta.ts`
with numbered sources and `<Cite n />`, `docs/research/` dossiers, the Gemini Deep Research
digest rules ("a lead, not a citation").

## Bottom line

- **[F]** Content is the product, and today it is thin: consultoría has about 1,650 words across
  ten chapters, banca de inversión and big law about 2,500 each, the other four are outlines, and
  every chapter is reviewed by `founder` [S48]. A student reading «Consultoría» gets a careful
  summary, not "the guide that gets you in".
- **[R]** Make **one guide excellent before the launch: consultoría**, with your friends as
  writers and three professionals as named reviewers. Then banca de inversión and big law get
  reviewers (they already have the most text). The rest stay outlines, out of search engines.
- **[R]** Add a **claims ledger**: every factual sentence points to a source _and_ a verbatim
  quote, with the date it was checked. It makes AI-assisted research safe, lets CI catch
  unsupported claims, and is the evidence behind "con fuentes".

## 1. What counts as a source

| Tier  | Type                                                                                                                                                                 | Use                                                                                      | Examples                                               |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 1     | Official primary: the firm's own careers page or press release, regulators and laws (BOE, CNMV, Colegios de Abogados), universities' official pages, programme rules | Any fact about a process, requirement, date or programme                                 | Bain Madrid students page; BOE on the Máster de Acceso |
| 2     | Named studies and reports with a method: salary guides (Michael Page, Hays, Robert Walters), official statistics (INE, SIIU), sector associations                    | Pay ranges, market size, trends                                                          | A salary guide PDF, page number noted                  |
| 3     | Reputable press with a named source                                                                                                                                  | Context, news (hiring freezes, mergers)                                                  | Expansión, Cinco Días, El Confidencial                 |
| 4     | Experience: interviews with professionals, reviewer comments, student testimonies (18+, consented)                                                                   | How it feels, tips, common mistakes. **Labelled «Experiencia»**, never presented as fact | "Una consultora de segundo año nos contó…"             |
| Never | Forums, Reddit, anonymous posts, prep-company blogs as evidence, chatbot output, the Deep Research PDF itself                                                        | At most as a lead to find a tier-1/2 source                                              |                                                        |

Rules carried over (they are the brand): Spain first; pay only from named studies and per level,
never per firm; never infer dates; never name "target" universities; never segment by year of
degree (showing a firm's own published eligibility rule, cited, is fine).

## 2. Claims ledger (new)

One file per industry: `content/industrias/<slug>/claims.yaml`.

```yaml
# Illustrative entry: the claim and quote below are placeholders, not checked facts.
- id: cons-proceso-003
  chapter: proceso
  claim: "<one sentence as it will read in the guide>"
  kind: fact # fact | experience | estimate
  source: 12 # index in meta.ts sources
  quote: "<verbatim text copied from the page, 25 words max>"
  url: https://www.bain.com/es/careers/hiring-process/what-to-expect/
  checked_at: 2026-12-10
  checked_by: agent:deepseek-v4-pro # then human
  reviewed_by: null # reviewer slug once a professional confirms
```

**[R]** CI checks (cheap, deterministic):

1. Every `<Cite n={k} />` points to an existing source (partly exists).
2. Every `claims.yaml` entry has a quote, URL and `checked_at`; `kind: fact` needs tier 1-2.
3. A monthly link check marks sources that return errors (one scheduled job, a few minutes).
4. Chapters past `next_review` show «Pendiente de revisión» automatically.
5. Banned patterns: dates in prose without a citation nearby, firm names next to pay figures,
   the phrase «universidades target».

The ledger is not shown in full to readers at first; each chapter's source list stays as today.
Later, a «Cómo lo sabemos» link per chapter can expose it (a trust feature competitors do not
have).

## 3. Workflow and roles

States (stored in `meta.ts` per chapter): `outline → researched → drafted → checked → reviewed → published → due`.

| Step         | Who                                                   | Output                                                                                        | Done when                                                     |
| ------------ | ----------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| 1. Questions | Pablo + friend writer                                 | 10-15 questions a student actually asks about this chapter                                    | Agreed list in the brief                                      |
| 2. Research  | Research agent (Antigravity or Gemini with grounding) | Candidate sources; then verbatim quotes extracted from fetched official pages into the ledger | Every question has 1+ tier-1/2 claim or is marked "no source" |
| 3. Draft     | Friend writer (or agent from the ledger only)         | MDX in the template (§4), every fact linked to a ledger id                                    | No sentence states a fact without a ledger id                 |
| 4. Check     | A different model + script                            | Report: unsupported sentences, quotes not found verbatim on the page, stale sources           | Zero unsupported facts                                        |
| 5. Review    | Named professional reviewer                           | Comments in a Google Doc or PR; "OK to publish with my name"                                  | Written OK stored in `docs/content/reviews/`                  |
| 6. Publish   | Pablo                                                 | Merge; `reviewer`, `reviewed_at`, `next_review` set                                           | Live, in sitemap only now                                     |
| 7. Maintain  | Agent weekly "data round", Pablo approves             | Updated windows, events, broken links                                                         | Report in `docs/content/rounds/YYYY-WW.md`                    |

**Using AI without inventing anything:** the writer drafts only from the ledger; the checker
script confirms each `quote` appears verbatim in the page text fetched at `checked_at` (store
the fetched text in a private cache folder, not in the repo); the checker model only flags, it
never adds facts; no chatbot output is ever a source.

## 4. Guide template (each industry)

Use the existing ten chapters; this is the inside of each chapter.

1. **En 30 segundos**: three bullets a student can repeat to a friend.
2. **Cómo funciona en España**: the facts, cited.
3. **Qué buscan**: what the firms say they look for (cited), then reviewers' experience (labelled).
4. **Fechas y ventanas**: only cited windows; otherwise «La firma no publica fechas; revisa su página».
5. **Cómo prepararte**: numbered, concrete actions, linking to Preparación and the exercise.
6. **Errores habituales**: from reviewers and interviews (labelled «Experiencia»).
7. **Si apuntas a Londres u otro país**: optional, labelled contrast.
8. **Fuentes** and **Revisado por** (name, role, firm type, date; reviewer's choice on naming the firm).
9. **Siguiente paso** band (exists).

Style: tú, short sentences, numbers with units, no hype, no em dashes, Spanish terms first with
the English term in brackets once («entrevista de caso (case interview)»).

## 5. Expert reviewers

**How to find them** (in this order): friends' network in consulting (the fastest), alumni of
your university on LinkedIn (message template in `13-go-to-market.md`), student clubs' alumni
boards, speakers at university career events, authors of good LinkedIn posts about Spanish
processes.

**How to motivate them** (no money at first):

- Public credit: their name, role and firm type on the chapter and on a «Consejo editorial» page
  they can share on LinkedIn.
- Small, bounded ask: 45 minutes to review one chapter, comments in a Google Doc.
- Impact: "the guide you wished you had"; many seniors mentor anyway.
- Early access to Path's data (calendar, events) and invitations to speak at partner clubs.

**Guardrails**: reviewers sign a one-page agreement (licence to Path, consent to be named,
conflicts of interest declared). A reviewer from firm X never reviews claims about firm X alone.
Reviewers are 18+ and their contact details stay private.

## 6. Review cadence

| Content                      | Cadence                                                                                    |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| Programme windows and events | Weekly data round (agent reads, Pablo approves)                                            |
| Process chapters             | Every 6 months or when a firm changes its page                                             |
| Pay chapters                 | When a new edition of the cited study appears (yearly)                                     |
| Everything else              | Every 12 months                                                                            |
| Reader-reported errors       | Answer within 72 hours; fix or explain within 7 days; log in `docs/content/corrections.md` |

## 7. Priorities

| Order | Guide or piece                                             | Why                                                                              | Target                      |
| ----- | ---------------------------------------------------------- | -------------------------------------------------------------------------------- | --------------------------- |
| 1     | **Consultoría** (all ten chapters + exercise)              | Largest entry volume, friends can write and find reviewers, strong spring events | Reviewed before 15 Feb 2027 |
| 2     | Cross-industry guide **Entrevistas de caso**               | Serves consulting, PE and strategy roles; strong search demand                   | With consultoría            |
| 3     | Cross-industry guide **CV y carta** (Spanish + English CV) | Every student needs it; links to Revisar CV and Encaje                           | March 2027                  |
| 4     | Banca de inversión: reviewer pass + gaps                   | 2,600 words already; spring insight programmes                                   | March-April 2027            |
| 5     | Big Law: reviewer pass + gaps                              | 2,400 words already; legal requirements well sourced                             | April-May 2027              |
| 6     | Data science and IA                                        | Growing demand; Pablo's own field                                                | Before September 2027       |
| 7     | Private equity                                             | Small entry volume for juniors                                                   | Autumn 2027                 |
| 8     | Emprendimiento                                             | Different shape (no "process"); needs its own template                           | 2028                        |

Until a guide reaches step 6, its pages stay `noindex` and out of the sitemap (brief
`17-agent-briefs/02-launch-scope-and-trust.md`).

## 8. Quality metrics (no tracking needed)

- Share of factual claims backed by tier-1/2 sources (target 100 % in reviewed guides).
- Chapters reviewed by a named professional (target: consultoría 10/10 by launch).
- Median days from a reported error to a fix (target under 7).
- Broken source links found by the monthly check (target 0 older than 7 days).
