# 13. Go-to-market and launch

Legend and sources: `sources.md`. Constraints from Pablo (2026-12-02): faceless brand; a friend
runs social media; launch January-February 2027; about 8-10 hours a week (assumed).

## Bottom line

- **[R]** Launch **narrow and deep**: «La guía de consultoría con fuentes, revisada por gente que
  trabaja en ello» on **15 February 2027** (after January exams), with banca de inversión and big
  law as secondary guides, everything else `noindex`.
- **[R]** Distribution in this order: **student clubs** (trust and reach per hour of effort), a
  **weekly habit** (newsletter + WhatsApp channel + «abre esta semana» posts), **faceless social**
  run by your friend, and **SEO** as the slow compounding channel.
- **[F]** A faceless brand is a real cost on TikTok and Instagram, where people follow people. It
  can work with formats that make the content the protagonist (data with sources, calendars,
  screen walkthroughs) and with student voices (testimonials, 18+, consented).
- **[E]** Targets are modest on purpose: 3,000 monthly visitors by end of March, 6,000 by June,
  12,000-15,000 in the autumn season.

## 1. Message

- **Promise**: «Cómo entrar de verdad, con fuentes y fechas.»
- **Proof**: «Cada dato lleva su fuente. Lo revisan profesionales del sector. Gratis. Tu CV no sale
  de tu dispositivo.»
- **Tone**: tú, direct, no hype, no "domina el proceso", no emojis-as-bullets; numbers with
  sources.
- **Name use**: "Path" plus a descriptor in every first contact («Path, la guía de carreras con
  fuentes») until the brand is known.

## 2. Channels

| Channel                        | Role                                      | Owner                        | Cadence                            | Format                                                                                     |
| ------------------------------ | ----------------------------------------- | ---------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------ |
| Student clubs and associations | Trust, first users, events                | Pablo + friend               | 2 new clubs a month                | Club toolkit (`12`), co-hosted case night, a Path page per club                            |
| Newsletter «Path Semanal»      | Habit, owned audience, later sponsor slot | Agent drafts, Pablo approves | Weekly (Sunday evening)            | 5 items: windows opening, events, one guide highlight, one data point with source, one tip |
| WhatsApp channel               | Where students already are                | Friend                       | Weekly, same content as newsletter | Short text + link                                                                          |
| Instagram                      | Reach, saves and shares                   | Friend                       | 3 posts a week                     | Carousels: «Dato con fuente», «Abre esta semana», «Proceso de X en 5 pasos»                |
| TikTok                         | Reach among first-years                   | Friend                       | 3 short videos a week (same ideas) | Screen recordings of Path, text on screen, voice-over by the friend (no face needed)       |
| LinkedIn (company page)        | Reviewers, employers, credibility         | Pablo                        | 1 post a week                      | Reviewer welcomes, monthly "what we learned", employer-facing data                         |
| SEO                            | Compounding                               | Agents + Pablo               | Continuous after launch            | §4                                                                                         |
| University career services     | Legitimacy                                | Pablo                        | Opportunistic                      | Ask to be listed as a free resource                                                        |
| Ambassadors                    | Campus reach                              | Friend                       | From April                         | 1 per campus, no money: credit, LinkedIn recommendation, early access                      |

## 3. Launch plan in phases

| Phase              | Dates                    | Goal                                               | Numeric targets [E]                                                                             | Exit criterion                                             |
| ------------------ | ------------------------ | -------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Private beta       | 16 Dec 2026 - 7 Feb 2027 | Learn what students need; fix trust problems       | 40 testers (friends' networks + 2 clubs), 15 interviews, 3 named consulting reviewers           | Consultoría reviewed; no P0 bugs; legal texts final        |
| Soft public launch | 15 Feb - 31 Mar 2027     | Indexing, first organic traffic, club partnerships | 3,000 visitors/month, 300 accounts, 400 newsletter subscribers, 5 partner clubs                 | Search Console shows impressions on 20+ consulting queries |
| Spring             | Apr - Jun 2027           | Second guide reviewed, employer pilots             | 6,000 visitors/month, 800 accounts, 1,200 subscribers, 8 clubs, 3 employer pilots               | One employer says it would pay in September                |
| Summer prep        | Jul - Aug 2027           | Build for the season, little promotion             | Content for IB/Big Law reviewed; club toolkit v2                                                | Season plan and media kit ready                            |
| Season 2027-28     | Sep - Nov 2027           | Peak recruiting; first revenue                     | 12,000-15,000 visitors/month, 2,500 accounts, 3,000 subscribers, 15 clubs, 5-10 paid placements | Revenue covers running costs                               |

## 4. SEO for when `noindex` goes

Technical (before 15 Feb):

1. Index **only reviewed pages**; outline and «En preparación» pages keep `noindex` and stay out
   of `sitemap.ts` (brief 02).
2. One canonical URL per page; `BreadcrumbList` and `Article` structured data with `dateModified`
   = `reviewed_at`; author/reviewer shown on page.
3. Verify Google Search Console and Bing Webmaster Tools; submit the sitemap.
4. Keep Lighthouse SEO and performance gates (they run nightly after the CI diet).

Content clusters for consulting (each page answers one real query, only with cited facts):

| Query family (Spanish)                                | Page                                               |
| ----------------------------------------------------- | -------------------------------------------------- |
| cómo entrar en consultoría (estratégica) en España    | Consultoría hub + «Cómo funciona»                  |
| proceso de selección consultoría / entrevista de caso | «Proceso» + guía transversal «Entrevistas de caso» |
| prácticas de verano consultoría 2027                  | Calendar filtered by industry (cited windows only) |
| qué estudiar para trabajar en consultoría             | «Perfiles»                                         |
| sueldo consultor junior España                        | «Sueldos» (cited studies, by level)                |
| ejemplos de casos de consultoría                      | «Ejercicio» + banco de preguntas                   |

Off-page: club pages linking to Path, reviewers sharing their chapter, university resource lists.
No link buying, no AI-generated filler pages.

## 5. First four weeks of content (from 15 February)

| Week           | Instagram / TikTok (3)                                                                                                                                 | LinkedIn (1)                                                   | Newsletter + WhatsApp                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- | --------------------------------------------- |
| 8-14 Feb (pre) | «Llega Path» (what it is in 3 slides); «Por qué cada dato lleva fuente»; walkthrough of the consulting hub                                             | Launch announcement with the reviewers' names                  | Beta testers only: thank you + what changed   |
| 15-21 Feb      | «Cómo funciona una entrevista de caso, en 5 pasos (con fuentes)»; «Abre esta semana»; «Mito vs dato: ¿hay que ser de ADE?» (Perfiles chapter)          | "What 40 beta testers taught us"                               | Issue #1                                      |
| 22-28 Feb      | «Calendario de primavera: programas e insight days con fuente»; Encaje walkthrough («tu CV no sale de tu móvil»); student testimonial (18+, consented) | Welcome a reviewer                                             | Issue #2                                      |
| 1-7 Mar        | «Qué pasa en una ronda de assessment» (cited); «Abre esta semana»; question-bank walkthrough                                                           | Data post: queries students search (Search Console, aggregate) | Issue #3                                      |
| 8-14 Mar       | «Errores habituales en un caso» (reviewer experience, labelled); «Abre esta semana»; «Cómo usar Candidaturas»                                          | Club partnership highlight                                     | Issue #4 + first «Avísame cuando abra» prompt |

Production rule: an agent drafts each carousel from a published chapter and its claims ledger;
the friend designs and posts; Pablo approves anything with a number or a date.

## 6. Measuring without invasive analytics

| Question                      | Method                                                                                                                                                               |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| How many people come, to what | Server-side daily counters per route group (`04` §6)                                                                                                                 |
| Where they come from          | Short links per club and per campaign (`/c/<slug>` → 308, counted server-side); optional one-question «¿Cómo nos conociste?» at sign-up, stored only as an aggregate |
| What they search              | Google Search Console (aggregate)                                                                                                                                    |
| Do they come back             | Accounts with activity in the last 30 days (DB count); active alert subscribers                                                                                      |
| Is the newsletter useful      | Subscribers and unsubscribes; replies; **no open or click pixels** (turn tracking off in the email provider **[?]** check the setting)                               |
| Social                        | Each platform's own post insights (no Path code involved)                                                                                                            |
| Qualitative                   | 15 beta interviews, then 5 a month                                                                                                                                   |

## 7. Ready-to-use messages (Spanish, adapt before sending)

**To a student club**

> Hola, soy Pablo, estudiante y creador de Path (pathcareers.app), una guía gratuita para entrar
> en consultoría y otras industrias desde España, donde cada dato lleva su fuente. Nos gustaría
> que vuestro club la probara antes del lanzamiento y nos dijera qué falta. A cambio: una página
> del club en Path, plantillas para vuestros eventos y una noche de casos organizada juntos.
> ¿Os encaja una llamada de 15 minutos esta semana?

**To a potential reviewer (alumni, LinkedIn)**

> Hola, [nombre]. Estoy preparando con unos amigos una guía gratuita y con fuentes sobre cómo
> entrar en consultoría desde España. ¿Te animarías a revisar un capítulo (unos 45 minutos, con
> comentarios en un documento)? Si te parece bien, aparecerías como revisor con tu nombre y tu
> rol, y puedes retirarlo cuando quieras. Ningún dato tuyo se publica sin tu permiso.

**Beta interview script (20 minutes, notes only, 18+)**

1. ¿En qué punto estás y qué industria te interesa?
2. La última vez que buscaste cómo era un proceso de selección, ¿dónde miraste? ¿Qué te sirvió?
3. ¿Qué te dio más miedo o confusión del proceso?
4. (Mientras usa Path) ¿Qué harías ahora? ¿Qué esperabas encontrar aquí?
5. ¿Te fías de lo que pone? ¿Por qué sí o por qué no?
6. ¿Has pagado alguna vez por prepararte? ¿Por qué y cuánto?
7. ¿A quién se lo enseñarías?
