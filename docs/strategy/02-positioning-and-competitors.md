# 02. Positioning and competitors

Legend and sources: `sources.md`.

## Bottom line

- **[R]** Position Path as **the honest, sourced guide to getting into demanding industries from
  Spain, free to read, with real people behind it**. Not "a job board", not "an AI career coach".
- **[E]** What nobody else combines today: Spanish, Spain-first, every claim cited and dated,
  named professional reviewers, free core, privacy by design (the CV never leaves the browser),
  and the full path in one place (understand → prepare → apply → track).
- **[R]** The defensible part is **not the code** (copyable), **not the guides** (copyable, and
  chatbots paraphrase them), but four things that compound: a reputation for accuracy, a network
  of named reviewers, a living calendar and event radar kept fresh every week, and distribution
  through student clubs.

## 1. Competitor map

| Category                         | Examples                                                                                                                                   | What they do well                                   | Where they are weak for Path's audience                                           | Threat                       |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------- |
| University career services       | Career centres, often on JobTeaser [S29]; university blogs                                                                                 | Trusted, access to employers, free                  | One university at a time; generic; few industry deep-dives; uneven quality        | Medium (partner, not enemy)  |
| Employer-funded student networks | Bright Network (UK) [S31], Forage (simulations) [S30], JobTeaser [S29]                                                                     | Free for students, paid by employers: proven model  | Not Spain-first (Bright Network) or not industry guides (Forage, JobTeaser)       | Medium-high if they localise |
| International prep platforms     | PrepLounge (~EUR 79 one-off premium), CaseCoach (~USD 49/month), Wall Street Prep (~USD 499) [S32]; Road to Offer with Spanish pages [S34] | Depth, case libraries, partner networks, strong SEO | English-first; Spain is a footnote; paid; little on Spanish processes, law, dates | High in consulting prep      |
| Spanish academies and tutors     | Club MBA prep sessions EUR 60-180 [S33]; university microcredentials (UC3M EUR 150) [S33]; private tutors                                  | Human, personal, local                              | Expensive per hour, small scale, no free layer                                    | Low-medium                   |
| AI interview tools               | InterviewGuru (USD 10/session) [S33], chatbots                                                                                             | Instant, cheap                                      | Generic, no Spain context, privacy concerns, hallucinated facts                   | Medium                       |
| General job boards               | InfoJobs, LinkedIn, Indeed                                                                                                                 | Volume of postings                                  | Not a guide; junior elite tracks drown in noise                                   | Low                          |
| Student clubs and associations   | Finance and consulting clubs, case competitions                                                                                            | Trust, peers, events, sponsor money                 | Volunteer-run, knowledge lost every year, one campus                              | **Partner**                  |
| Creators                         | TikTok/Instagram/LinkedIn creators on finance and consulting careers                                                                       | Reach and motivation                                | No sources, personal anecdote, no tools                                           | Low-medium (also a channel)  |
| General chatbots                 | ChatGPT, Gemini                                                                                                                            | Free, instant, conversational                       | Unverified, undated, generic; no calendar, alerts or tracker                      | **High**                     |

Prices are secondary-source figures and change; check before quoting publicly.

## 2. What Path offers that does not exist (honest version)

| Claim we can make today                                                   | Status in the repo                                               |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Spain-first guides with every claim cited and a next-review date          | True for 3 guides, but self-reviewed (`reviewer: founder`) [S48] |
| CV analysed on your device (WebAssembly), never uploaded                  | True (Encaje, `cw-wasm`)                                         |
| AI practice with your own key, nothing stored by Path                     | True (BYOK, tested in `e2e/security.spec.ts`)                    |
| Official postings only, no scraping                                       | True (APIs with terms in `crates/cw-sources`)                    |
| Application tracker, saved items, alerts in one place                     | Tracker and saved items live; alerts not yet sending             |
| Calendar of programme windows with official sources, dates never invented | Structure live; content thin                                     |
| Reviewed by professionals                                                 | **Not yet.** Do not claim it until a named reviewer signs off    |
| Community                                                                 | **Not yet.** Empty pages                                         |

**[R]** The launch message must only use the first six lines. "Revisado por profesionales" is the
single most valuable trust claim and it has to be earned first in consulting (friends' network).

## 3. Positioning statement

> Para universitarios en España que quieren entrar en consultoría, banca, grandes despachos y
> otras industrias exigentes, Path es la guía gratuita que te dice cómo funciona de verdad cada
> proceso, con fuentes y fechas, y te ayuda a prepararte y seguir tus candidaturas. A diferencia
> de los foros, los cursos en inglés y los chatbots, cada dato lleva su fuente y la revisa gente
> que trabaja en el sector.

Proof points, in order: (1) fuentes y fechas en cada dato; (2) revisado por profesionales del
sector (once true); (3) gratis y sin anuncios encubiertos; (4) tu CV no sale de tu dispositivo.

**[R]** Copy consequences when sponsorship starts: the footer line «sin anuncios» [S49] must
become «sin anuncios encubiertos: lo patrocinado siempre va etiquetado», and the same day the
editorial-independence page goes live (`11-monetization.md`).

## 4. Defensible advantage: how to build it

| Moat                    | How it compounds                                                               | First step (owner)                                                             |
| ----------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Accuracy reputation     | Every correction is public and fast; dated claims; reviewers named             | Claims ledger for consulting (`07-content-system.md`), Pablo + agents          |
| Reviewer network        | Reviewers bring colleagues; their names on pages bring trust and links         | Three consulting reviewers via friends before launch (Pablo, friends)          |
| Freshness of Spain data | A weekly calendar and event radar is tedious; competitors will not maintain it | Weekly 2-hour "data round" with an agent doing the reading, Pablo approving    |
| Club distribution       | Each club adopts Path for its members and passes it on to next year's board    | Club toolkit and two partner clubs in the beta (friend in charge of community) |
| Brand                   | "Path dice X" becomes a reference in WhatsApp groups                           | Consistent faceless formats, `13-go-to-market.md`                              |

What is **not** a moat and should not get disproportionate time: more industries at once, more
tools, more visual polish, the Rust engine as such.

## 5. Uncomfortable points (direct)

1. **Seven industries with 8-10 hours a week cannot all be excellent.** Seventy chapters of
   reviewed content is a year of work for a small team. The current breadth reads as ambition to
   us and as "unfinished" to a student who lands on an outline page.
2. **The name "Path" is generic.** It is weak for search, likely crowded as a trademark
   (`08-legal-and-company.md`), and the domain carries the brand ("pathcareers"). Keep it, but
   test the trademark before spending on visual identity again.
3. **Privacy is a feature students rarely choose for.** Keep it, but lead with usefulness
   (sources, dates, calendar) and use privacy as a reason to trust, not as the headline.
