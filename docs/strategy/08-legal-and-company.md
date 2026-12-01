# 08. Legal and company: entity, invoicing, contracts, trademark

Legend and sources: `sources.md`. **General information, not legal or tax advice.** Everything
here needs a gestor (tax and Social Security) or a lawyer (contracts, IP) before money moves.
What to publish and IP of third-party content is in `05-privacy-and-compliance.md` §10.

## Bottom line

- **[R]** **Do not register anything yet.** No revenue, no entity. Registering as a sole trader
  costs at least EUR 88.64 a month in 2026 with the flat rate [S42], about EUR 1,060 a year, which
  Path will not earn in its first months.
- **[R]** Register the day a paying deal is signed and the expected first-year income clearly
  exceeds the cost (rule of thumb **[E]**: at least EUR 2,000-3,000 of signed or highly likely
  revenue for the next twelve months). Until then, pilots with employers are free or paid in kind
  (for example, a firm hosts a club event).
- **[R]** Do **now** the things that are free and prevent fights later: a one-page collaboration
  agreement with each friend (roles, IP licence to Path, no equity unless written), a trademark
  search for "Path", and the legal texts with your real identity before launch.
- **[R]** Choose **sole trader first, SL later**. Move to an SL when a friend becomes a partner
  with equity, when profit passes roughly EUR 40,000 a year **[E]** (the usual point where
  corporate tax beats personal income tax, to confirm with a gestor), or when liability from the
  community or B2B contracts becomes material.

## 1. Sole trader (autónomo) vs limited company (SL)

| Aspect               | Autónomo                                                                                                                     | Sociedad limitada (SL)                                                                                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Set-up               | Online: tax registration (modelo 036/037) and Social Security (RETA). Free, one day                                          | Notary, registry, tax ID. EUR 1 minimum capital; roughly EUR 200-700 in fees [S43] **[?]**                                                             |
| Fixed monthly cost   | Flat rate EUR 88.64 in 2026 for 12 months, extendable 12 more if income below the minimum wage [S42]; then by income bracket | Administrator usually also in RETA (no flat rate for company administrators in some cases **[?]**); gestor EUR 50-120 a month **[E]**; annual accounts |
| Tax on profit        | Personal income tax (IRPF), progressive                                                                                      | Corporate tax; new companies have a reduced rate in their first profitable years **[?]**                                                               |
| Liability            | Unlimited, personal assets exposed                                                                                           | Limited to the company's assets (with exceptions)                                                                                                      |
| Partners and equity  | Not possible (no shares)                                                                                                     | Shares, shareholders' agreement, vesting                                                                                                               |
| Credibility with B2B | Fine for small deals                                                                                                         | Better for universities and large firms; needed for some procurement                                                                                   |
| Startup Law benefits | No                                                                                                                           | Possible with an ENISA certificate (innovative, scalable) [S46] **[?]** Path may not qualify                                                           |

**[?] "Habitualidad":** older case law said low occasional income did not require Social Security
registration; since the 2023 contribution reform registration follows the activity, and the
authorities apply it broadly. **Ask the gestor before invoicing anything, even once.** Tax
registration (036/037) is always needed before issuing an invoice.

## 2. Help for young founders (check each before counting on it)

- **Flat rate** for new sole traders [S42] (the main one for Path's size).
- **University resources**: entrepreneurship office, incubator, legal clinic, business plan
  competitions with cash prizes: free and close to you.
- **Chamber of Commerce / PAE**: free advice and electronic set-up of an SL.
- **ENISA Jóvenes Emprendedores** (participative loans for young founders' SLs, needs co-funding)
  and the **Startup Law certificate** [S46]: only relevant if Path becomes an SL with growth plans.
- **Regional youth entrepreneurship grants**: vary by autonomous community and year; look them up
  when you know your registered address.

## 3. Charging legally

| Topic                  | What to know                                                                                                                                                                                                                                                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Invoices               | Numbered series, your name/NIF and the client's, date, description, base, VAT, total.                                                                                                                                                                                                                                                                   |
| VAT                    | 21 % on Path's services to Spanish clients. Spain has no small-business VAT exemption today (Directive 2020/285 not transposed) [S45]. Business clients in other EU states: reverse charge, which needs registration in the intra-EU operators register (ROI) **[?]**. Consumers across the EU: OSS rules if cross-border sales pass EUR 10,000 a year. |
| Income tax withholding | Applies to professional activities; Path's activity (website, advertising, platform) is probably a business activity without withholding **[?]** gestor to pick the activity code (IAE epígrafe).                                                                                                                                                       |
| Invoicing software     | Verifactu-compliant software is mandatory from 2027-01-01 for companies and 2027-07-01 for sole traders under RDL 15/2025 [S41]; a further delay to 2028 has been reported **[?]**. Use a certified invoicing app (several have free tiers); do not build invoicing into Path.                                                                          |
| B2B payments           | Invoice + bank transfer. No payment gateway needed for sponsorships.                                                                                                                                                                                                                                                                                    |
| B2C payments (later)   | A merchant of record (handles EU VAT, invoices, refunds) is simpler than Stripe for a solo founder, at a higher fee; Stripe is cheaper (about 1.5 % + EUR 0.25 for EEA cards [S9] **[?]**) but you handle VAT and invoices. Decide when a B2C product exists.                                                                                           |
| Refunds                | Consumers have a 14-day withdrawal right for online services; for digital content it can be lost only if they expressly consent to immediate supply and acknowledge the loss **[?]** lawyer to check wording.                                                                                                                                           |

## 4. Contracts

| Contract                                 | Key clauses                                                                                                                                                                                                                       | When                    |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| **Collaboration agreement with friends** | Role and time; IP: what they create for Path is licensed (or assigned) to Pablo/Path including commercial use, with the right to be credited; confidentiality; no equity or pay unless agreed in writing; how either side ends it | **This month**          |
| Reviewer agreement                       | Licence of their comments; consent to be named; conflicts of interest; no pay; can withdraw their name                                                                                                                            | Before the first review |
| Sponsorship (employers)                  | Placement, dates, price; mandatory «Patrocinado» label; **editorial independence** (no influence on guides, rankings or reviews); no user data shared; logo licence for the campaign; cancellation and refund; liability cap      | First paid deal         |
| Club partnership (free)                  | Co-branding rules; who publishes what; no exclusivity; data: Path never receives member lists                                                                                                                                     | First partner club      |
| University collaboration                 | Framework agreement (convenio); accessibility and data clauses; no processing of their students' data by Path                                                                                                                     | When a university asks  |
| Shareholders' agreement                  | Only with an SL: vesting (for example 4 years with a 1-year cliff), good and bad leaver, decisions, IP held by the company                                                                                                        | If a friend gets equity |

The most common founder mistake with friends is a verbal "you'll get x %". **[R]** Write down
now that collaboration is voluntary and without equity, and that equity, if ever offered, will be
in a signed shareholders' agreement with vesting.

## 5. Trademark

- **[F]** National trademark fee about EUR 128 for the first class online under the 2024 schedule
  [S44] **[?]** check the 2026 table. An EU trademark costs several times more; not needed while
  Path is Spain-only.
- **[E]** "Path" alone is a common English word: likely earlier "PATH" marks in classes 35, 41 and
  42, and weak distinctiveness for education services. A combined mark ("Path Careers" or the
  word plus the compass logo) has better odds.
- **[R]** Steps: (1) this week, free search in TMview and the OEPM database for "path" in classes
  9, 35, 41, 42; (2) if no conflicting earlier marks for education or job services, file a Spanish
  mark in **class 41** (education, career guidance) before the big social push in February, if you
  approve the one-off EUR 130-150; (3) add class 35 (job advertising) when employer revenue
  starts. If the search shows conflicts, decide on a new name **before** spending on brand
  materials (`16-open-decisions.md`, D6).
- Social handles: reserve `pathcareers` (or the chosen name) on Instagram, TikTok and LinkedIn this
  week; it is free.

## 6. Legal texts to update before launch

1. Aviso legal: identity (§1 of `05`), contact email, purpose of the site.
2. Privacy policy: identity, complete processor list (GitHub), legal bases per activity (`05` §2),
   retention, rights, AEPD complaint, transfers, minors section.
3. Terms: what Path is and is not (no guarantee of getting a job), BYOK responsibility, conduct
   rules, sponsored content policy, limitation of liability within consumer law.
4. Cookies: unchanged while only necessary cookies exist.
5. New: editorial and sponsorship policy page; accessibility statement; `security.txt`.

## 7. Questions for the gestor (one session)

1. Do I need RETA registration for a first sponsorship of EUR 300-500, or only the tax
   registration? What is my real monthly cost in 2027?
2. Which activity code (IAE) fits Path (website with advertising and paid services)? Any
   withholding?
3. Spanish VAT on sponsorships; what changes with a client in another EU country?
4. Which invoicing app is Verifactu-compliant and free or cheap for my volume?
5. At what profit does an SL become better for me? What does an SL cost per year all-in?
6. If a friend joins with equity, how should we split and vest it?
7. Can expenses (domain, Google AI Pro, model credits, hosting) be deducted from day one?
8. Any regional grant for young founders where I am registered?

## 8. Questions for the lawyer (add to `05` §12)

1. Collaboration agreement for friends: licence or assignment of copyright? Moral rights?
2. Sponsorship contract template: what must the editorial-independence clause say?
3. Trademark: is "Path" registrable for class 41 given the search results?
4. Liability: as a sole trader, how exposed am I for community content or a wrong date in a guide?
