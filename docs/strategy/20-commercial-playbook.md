# 20. Commercial playbook: the best realistic outcome

Legend and sources: `sources.md`. Builds on `11-monetization.md` (what to sell) and
`13-go-to-market.md` (how students arrive). This document is the **how and when to sell**, with
targets and the points where the plan changes on its own.

## 1. The outcome we optimise for

**[R]** By 30 November 2027: revenue in the 2027-28 season covers running costs and sole-trader
fees for two consecutive months, with 5-10 paying organisations and a renewal intent from at
least half of them. By May 2028: EUR 10,000-20,000 a year run-rate **[E]**, which is the point
where an SL, a paid collaborator or a second product line become real options.

Everything below is ordered to make the **September-November 2027 recruiting season** the first
paid season. Students recruit then, job fairs happen then, and employers spend then [S28].

## 2. The flywheel

1. Reviewed, sourced guides → rank in search and get shared in clubs.
2. Students subscribe (alerts, newsletter) and **declare the industries they care about**
   (self-declared, opt-in, used only in aggregate).
3. Aggregate audience per industry («1.200 suscriptores interesados en consultoría») is what an
   employer buys: reach in a segment, without profiling anyone.
4. Revenue pays hosting and lets reviewers be thanked (events, visibility), which improves the
   guides.

The product consequence (already in the backlog): newsletter interests by industry (E14), counts
per industry page (E06), an `/empresas` page with live aggregate numbers (E19).

## 3. Who buys, in order

| Rank | Segment                                                    | Why they buy                                                       | Typical buyer                    | Offer                                        |
| ---- | ---------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------- | -------------------------------------------- |
| 1    | Mid-size and boutique consultancies with junior programmes | Need applicants who understand consulting; cannot be at every fair | Talent acquisition / campus lead | Featured programme + newsletter + case night |
| 2    | M&A boutiques and mid-market banks                         | Small analyst classes; want motivated finance students             | Partner or HR generalist         | Featured programme, Reto Path                |
| 3    | Mid-size law firms                                         | Compete with the big firms for trainees                            | HR / recruitment partner         | Featured programme, Big Law calendar         |
| 4    | AI and data start-ups hiring juniors                       | Tiny employer brand, high hiring need                              | Founder or first recruiter       | Featured posting/event, low price            |
| 5    | Sponsors of student clubs (banks, Big Four)                | Already pay clubs; Path makes club events more visible             | Employer-branding team           | Sponsored club event via the club            |
| 6    | Prep providers and academies (newsletter only, vetted)     | Reach serious candidates                                           | Marketing                        | Newsletter slot, labelled                    |

**How to build the target list without scraping** (Pablo + agent, 3 hours, in March): firms named
in the guides' «Empresas» chapters and `config/companies.yaml`; exhibitor lists in public job-fair
dossiers [S28]; firms posting junior roles through the official APIs (`/ofertas`); firms that
sponsor partner clubs. Keep the list in a private spreadsheet (company, segment, contact role, last
touch, stage), not in the repo: it contains personal data of contacts.

## 4. Pipeline and targets

| Stage          | Definition                             | Target by 31 Jul 2027 [E] | Target by 30 Nov 2027 [E] |
| -------------- | -------------------------------------- | ------------------------- | ------------------------- |
| Prospects      | On the list, right segment             | 60                        | 120                       |
| Conversations  | A call or a written exchange           | 20                        | 40                        |
| Pilots (free)  | Placement or event run, results shared | 5                         | —                         |
| Paid deals     | Invoice issued                         | 0 (by design)             | 5-10                      |
| Renewal intent | Says yes to next season                | —                         | ≥ 50 % of paid            |

Pilots end with a one-page result: views of the placement, clicks to the official link (counted
server-side), subscribers in the segment, and a quote from a student (18+, consented).

## 5. Offer ladder and prices (season 2027-28)

| Step | Product                                                                  | Price [E]          | Purpose                 |
| ---- | ------------------------------------------------------------------------ | ------------------ | ----------------------- |
| 1    | Free pilot (one featured programme or event, Apr-Jul)                    | EUR 0              | Proof and a case study  |
| 2    | Featured, one industry, one half-season                                  | EUR 190 + VAT      | Entry product           |
| 3    | Featured, all relevant industries                                        | EUR 450 + VAT      | Multi-track employers   |
| 4    | Season bundle: featured + 4 newsletter slots + co-hosted club case night | EUR 900 + VAT      | Main product            |
| 5    | «Reto Path» case competition with a partner club                         | From EUR 900 + VAT | Brand and hiring events |

Rules: no discounts after the pilot; a price list on `/empresas` from season two (transparency is
part of the brand); maximum three featured items per industry page; every placement expires on
its date automatically (E27).

## 6. Sales calendar

| Months       | Commercial activity                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Mar-Apr 2027 | Build the target list; first 10 conversations; recruit 5 pilots                                                                               |
| Apr-Jul 2027 | Run pilots; collect results; draft the media kit; **pitch the autumn season in May-July**, when campus budgets for the autumn are set **[E]** |
| Sep-Nov 2027 | Deliver paid placements; weekly newsletter with sponsor slot; Reto Path in October-November                                                   |
| Nov-Dec 2027 | Renewals and spring 2028 pitches; first annual review of prices                                                                               |

## 7. When the first money arrives (one checklist, no new decisions)

1. Gestor confirms the registration path; register (`08` §1).
2. Invoice from a Verifactu-compliant app; payment by transfer (`08` §3).
3. Vercel Pro and Supabase Pro the same week (`10` §5).
4. Footer copy to «Sin anuncios encubiertos…»; `/legal/patrocinio` live (`11` §3).
5. Placement goes live behind its flag, with the «Patrocinado» label checked by CI (E27).
6. Add the client to the RAT as a B2B contact (`05` §2).

## 8. Scripts (Spanish, adapt before sending)

**First email to an employer**

> Asunto: Estudiantes de consultoría que preparan vuestros procesos
>
> Hola, [nombre]. Soy Pablo, de Path (pathcareers.app), una guía gratuita con fuentes para entrar
> en consultoría y otras industrias desde España. Cada mes la usan [cifra real] estudiantes y
> [cifra real] están suscritos a avisos de consultoría. Esta primavera ofrecemos a cinco firmas un
> piloto gratuito: destacamos vuestro programa (etiquetado como patrocinado) en la guía de
> industria y el calendario, y os enviamos los resultados. ¿Os interesa una llamada de 15 minutos?

**Common objections**

| Objection                            | Answer                                                                                    |
| ------------------------------------ | ----------------------------------------------------------------------------------------- |
| «Ya vamos a las ferias»              | Path is where students prepare between fairs; cheaper than a catalogue ad (EUR 500 [S28]) |
| «¿Qué datos de candidatos nos dais?» | None, by design. You get reach in the industry and clicks to your official page           |
| «¿Podemos aparecer en la guía?»      | The guides are independent and reviewed; sponsorship is labelled and sits next to them    |
| «Sois muy pequeños»                  | Hence the free pilot and transparent numbers; you pay only if it works                    |

## 9. Points where the plan changes by itself

| Checkpoint  | If                                                       | Then                                                                                                                            |
| ----------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 31 Mar 2027 | Under 1,500 visitors/month or no partner club            | Double down on clubs and the newsletter; postpone employer outreach to May                                                      |
| 31 Jul 2027 | Fewer than 3 pilots **and** fewer than 1,500 subscribers | Switch the season offer to clubs and universities (club toolkit pro, workshops) and test paid human mock interviews             |
| 30 Nov 2027 | Revenue below running costs                              | Keep Path free and lean on Hobby/Free tiers again (non-commercial), treat it as a portfolio project, and reassess in the spring |
| 30 Nov 2027 | Revenue ≥ 2x running costs and renewals ≥ 50 %           | Plan an SL, a paid collaborator (content or sales) and the 2028 product line (paid mock interviews or university licences)      |

These checkpoints run in the quarterly review (`18` §5); the orchestrator drafts the comparison
and the recommended branch, Pablo approves.
