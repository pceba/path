# 01. Market: is there demand, how big, where students look today

Legend and sources: `sources.md` (`[F]` fact, `[E]` estimate, `[R]` recommendation, `[?]` validate).

## Bottom line

- **[E]** The audience that Path really serves (students in Spain who actively aim at consulting,
  investment banking, Big Law, private equity, data science, AI or founding a company) is a niche
  of roughly **40,000 to 90,000 students a year**, not the 1.8 million university students. That
  is enough for a sustainable small business, not for a venture-scale one on students alone.
- **[E]** The money in this niche is on the **employer side** (firms already pay EUR 550-2,950
  for a single job-fair stand [S28]) and in **one-off prep** (students pay EUR 60-180 per prep
  session [S33]). Recurring student subscriptions are the weakest bet (see `11-monetization.md`).
- **[F]** Demand is real but contested: international prep companies already publish Spanish,
  Spain-specific consulting content [S34], universities run their own career portals [S29], and
  general chatbots answer "cómo entrar en consultoría" for free.
- **[F]** Headwind: the Big Four were reported to cut under-30 hiring in Spain by 10-20 %,
  attributed to AI [S26] **[?]**. Fewer junior seats means more anxious students (more demand for
  prep) and tighter employer budgets (harder B2B sales).

## 1. Size of the audience

| Layer                                                                                                                                | Number                        | Type | How we got it                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| University students in Spain, 2023-24                                                                                                | 1,762,459 (78.2 % bachelor's) | [F]  | Ministry statistics via Europa Press [S23].                                                                                                                                                                        |
| University students in Spain, 2025-26                                                                                                | about 1.88 million            | [?]  | Secondary analysis of SIIU [S23]; open the official table before quoting.                                                                                                                                          |
| Students in fields that feed Path's industries (business, economics, law, engineering, computer science, maths, physics, statistics) | 700,000-900,000               | [E]  | Social sciences and law are the largest branch in Spain and engineering/architecture the second; we assume 40-50 % of all students. **Replace with the SIIU table by branch before any investor or partner deck.** |
| Of those, in the years when they decide and apply (second year of bachelor's to master's)                                            | 350,000-500,000               | [E]  | About half of a four-year cohort plus master's students.                                                                                                                                                           |
| Of those, actively aiming at a "demanding" track this year                                                                           | **40,000-90,000**             | [E]  | 10-20 %: the share that joins a finance or consulting club, does a case competition or applies to an internship programme. This is the core audience.                                                              |
| Spanish speakers abroad and in Latin America                                                                                         | Large, but out of scope       | [R]  | Path's value is Spain-specific (firms, processes, dates, law). Latin America would need different content. Do not chase it before Spain works.                                                                     |

**[E]** Yearly turnover matters more than the stock: each September a new cohort starts caring.
A realistic first-year reach is **5-10 % of the core audience** (2,000-9,000 students who use
Path at least once a month), given 8-10 hours a week and a faceless brand.

### Employer side

- **[F]** EY alone hired more than 2,000 people in Spain in FY2025, about 900 graduates or
  vocational students [S27]. Big Four, strategy houses, tier-2 consultancies, banks and the large
  law firms together hire several thousand juniors a year in Spain **[E]**.
- **[F]** Employers already buy student attention: university job-fair stands cost EUR 550-2,950
  plus VAT, catalogue ads EUR 500 [S28]; JobTeaser runs career-centre boards [S29].
- **[E]** The reachable paying segment for Path is not the Big Four (they have their own employer
  brand machines) but **boutiques**: M&A boutiques, mid-size consultancies, regional law firms,
  PE/VC funds, AI start-ups. There are hundreds in Spain; each hires a handful of juniors and
  cannot be at every job fair.

## 2. Search behaviour and where students get information today

What we know **[F]**:

- 31 % of people who applied to an InfoJobs offer in 2024 had university studies [S24]: generic
  job boards are used, but they are not where "how do I get into consulting" is answered.
- Among Spaniards aged 18-24, TikTok reaches 65 % and Instagram 51 % _for news_ [S25]. We found no
  reliable 2025-26 Spanish source on which networks students use specifically to research
  careers **[?]**.
- Universities publish career guides themselves (IE, Universidad Europea) and international
  players write Spanish pages about Spanish firms [S34]: there is search demand, or they would not.

What we infer **[E]** (to be confirmed in the beta interviews, see `13-go-to-market.md`):

1. **Clubs and peers first.** Finance and consulting clubs, older students and WhatsApp groups are
   the most trusted source for "what is the process at firm X this year".
2. **LinkedIn and firm career pages** for official windows and events.
3. **Instagram/TikTok** for motivation and first contact with an industry, not for detail.
4. **English-language prep sites** (PrepLounge, Wall Street Oasis, Mergers & Inquisitions) once a
   student is serious; they are UK/US-centred.
5. **Chatbots** (ChatGPT, Gemini) for first questions: fast, free and often wrong about Spanish
   dates and processes. This is Path's opening: _verified, dated and Spain-specific_ beats
   _fluent and generic_.

Search demand cannot be measured with free tools before indexing. **[R]** Measure it after the
February launch with Google Search Console (aggregate queries and impressions, no user
tracking) and keep a list of the 50 queries that bring people in.

## 3. Seasonality (shapes the launch date)

**[E]** Based on the programme windows already in `content/calendario/programas.yaml` and firm
pages cited in the guides (verify per firm, never infer dates):

| Months             | What students do                                                                   | What Path should push                             |
| ------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------- |
| September-November | Main recruiting season for internships and graduate programmes; job fairs          | Calendar, alerts, process guides, mock practice   |
| December-January   | Exams; late applications; assessment centres for some programmes                   | Light content; beta                               |
| February-April     | Spring internships, off-cycle, insight days, case competitions, women's boot camps | **Public launch (Feb 2027)**, events, preparation |
| May-July           | Exams, then summer internships start                                               | Content for the next cohort, reviewer recruiting  |

The February 2027 launch is well placed for spring events and insight programmes, and leaves
seven months to be ready for the September 2027 season, which is where the money is.

## 4. Market risks

| Risk                                                                                      | Likelihood | Impact | Mitigation                                                                                                                 |
| ----------------------------------------------------------------------------------------- | ---------- | ------ | -------------------------------------------------------------------------------------------------------------------------- |
| Chatbots answer "good enough" for free                                                    | High       | High   | Compete on what they cannot do: verified dates, named reviewers, live calendar, alerts, peers. Never publish generic text. |
| Fewer junior roles because of AI [S26]                                                    | Medium     | Medium | Broaden to AI, data and entrepreneurship tracks; content on how the junior role is changing (cited).                       |
| Niche too small for student subscriptions                                                 | High       | Medium | Revenue from employers and one-off services, not subscriptions (`11-monetization.md`).                                     |
| Universities and clubs see Path as a competitor                                           | Medium     | High   | Position Path as infrastructure for clubs: free toolkit, club pages, co-branded events.                                    |
| An established player (JobTeaser, PrepLounge, Road to Offer) localises properly for Spain | Medium     | High   | Speed and depth in one industry first; the reviewer network and community are slower to copy than pages.                   |
| Seasonality makes growth look flat for months                                             | High       | Low    | Plan by season; judge metrics year on year from the second year.                                                           |

## 5. What we still do not know (and how to find out cheaply)

1. **Exact counts by field of study**: SIIU tables by branch (official, free). Owner: research
   agent, one hour.
2. **Where students research careers**: 15 structured interviews in the private beta (script in
   `13-go-to-market.md`), plus one optional question at sign-up («¿Cómo nos conociste?»).
3. **Willingness to pay**: an honest interest list for a paid service (no fake checkout) in month
   4-6, see `11-monetization.md`.
4. **Employer willingness to pay**: five conversations with boutiques before building anything
   for employers.
