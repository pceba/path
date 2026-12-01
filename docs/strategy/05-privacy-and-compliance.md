# 05. Privacy, compliance and regulation

Legend and sources: `sources.md`. **This is general information to prepare a conversation with a
professional, not legal advice.** Items marked **[?]** must be validated by a lawyer before Path
charges money or opens the community. Questions for that lawyer are at the end.

## Bottom line

- **[F]** Path is already more careful than most products its size: minimum data, EU database,
  no analytics, magic link only, BYOK, export and deletion, an age gate in three layers [S50].
- **[F]** But it is **not launch-ready legally**: the legal notice and privacy policy ship with
  `{{CONTROLLER_NAME}}` and `{{CONTROLLER_ID}}` placeholders and describe a non-profit natural
  person [S49]; GitHub (which reads user emails in the alerts job) is missing from the processor
  list; there is no record of processing activities (RAT), no breach procedure and no DSA
  contact point.
- **[R]** Before removing `noindex`: fill the identity, add the missing processors, publish the
  RAT internally, write the breach runbook, label AI interactions (AI Act art. 50, in force since
  2026-08-02 [S37]) and fix the logo wall. All are documents or small copy changes.
- **[R]** Two red lines for the business: **never sell candidate screening, ranking or
  profile-targeted job ads to employers** (high-risk under the AI Act from 2027-12-02 [S37]), and
  **never show sponsored content selected by profiling a user** (show it by context: the page or
  filter the user chose).

## 1. Who is the controller

| Stage                  | Controller                                    | What the legal texts must say                                                                                                     |
| ---------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Now to first revenue   | Pablo, natural person                         | Real name, NIF, contact email, and that the project has economic aims (no longer "sin ánimo de lucro" once sponsorship is sought) |
| Sole trader (autónomo) | Pablo, natural person with a tax registration | Same, plus the trade name if used                                                                                                 |
| Company (SL)           | The SL                                        | Company name, NIF, registered office, registry data (LSSI art. 10)                                                                |

**[?]** Publishing Pablo's NIF and an address is uncomfortable but LSSI art. 10 asks for it when a
website is an economic activity. Ask the lawyer whether a free, pre-revenue site may omit the
address and how to publish a contact address without a home address (for example a coworking or
university incubator address once incorporated).

## 2. Record of processing activities (RAT)

The small-organisation exemption in GDPR art. 30(5) does not apply when processing is not
occasional, so **[R]** keep this table as `docs/legal/rat.md` (internal, private repo) and update
it in every PR that adds a table.

| Activity                          | Data                                                       | Subjects              | Legal basis (art. 6 GDPR)                           | Retention (see `04`)                 | Processors                            |
| --------------------------------- | ---------------------------------------------------------- | --------------------- | --------------------------------------------------- | ------------------------------------ | ------------------------------------- |
| Account and sign-in               | Email, birth year, display name, degree, target industries | Users 16+             | Contract (6.1.b)                                    | Life of account; 24 m inactive       | Supabase, Resend (magic link), Vercel |
| Consent records                   | Versions accepted, opt-ins, timestamps                     | Users                 | Legal obligation / accountability (6.1.c, art. 7.1) | Account life + limitation period [?] | Supabase                              |
| Workspace (saved, applications)   | What the user saves, companies applied to, notes           | Users                 | Contract                                            | Life of account                      | Supabase, Vercel                      |
| Posting alerts                    | Email, industries, last-sent date, unsubscribe token       | Users who opt in      | Consent (kept as today) and contract                | Until unsubscribe                    | Supabase, **GitHub Actions**, Resend  |
| Newsletter (planned)              | Email, consent                                             | Subscribers           | Consent (6.1.a) and LSSI art. 21                    | Until unsubscribe                    | Email provider                        |
| Security and abuse prevention     | Technical logs, rate-limit counters                        | Visitors, users       | Legitimate interest (6.1.f)                         | Short (days)                         | Vercel, Supabase                      |
| Contact, corrections, submissions | Name, email, message                                       | Anyone                | Legitimate interest / pre-contract                  | 12 months after closing              | Inbox provider, Supabase              |
| B2B contacts (employers, clubs)   | Work contact data                                          | Employees of partners | Legitimate interest (LOPDGDD art. 19)               | While the relationship lasts         | Inbox, invoicing tool                 |
| Community (phase 4)               | Alias, posts, reports, moderation decisions                | Users 18+ to post     | Contract; legitimate interest for moderation        | See `04` §5                          | Supabase                              |
| Peer practice (phase 4)           | Availability, preferences, email after mutual consent      | Users 18+             | Contract                                            | While active                         | Supabase, Resend                      |
| Beta interviews                   | Notes (no recordings)                                      | Volunteers 18+        | Consent                                             | Until the study ends                 | None                                  |

## 3. Minors: what 16 and 17 mean in Spain

- **[F]** LOPDGDD art. 7: from 14 a minor can consent to the processing of their own data [S35].
  Path's 16+ rule is stricter than the law.
- **[F]** The bill that would have raised the age to 16 lapsed with the dissolution of the Cortes
  in October 2026 [S36]. If the new legislature revives it, Path already complies.
- **[R]** Consequences for 16-17 year olds that stay in force: notices written so a 16-year-old
  understands them (GDPR art. 12); no contact with adults (Path rule: community posting and peer
  practice 18+); no profiling for marketing; sponsored content shown only by context. The age
  check (birth year + declaration, no ID) is proportionate for a free service with no adult
  contact. **[?]** Ask whether it stays proportionate once peer practice (1:1 with adults) opens.

## 4. LSSI-CE and cookies

- **LSSI art. 10** (identity, NIF, email): fill before indexing (§1).
- **LSSI arts. 20-21**: any commercial communication must be identifiable as such and, by email,
  needs prior consent (or an existing customer relationship for similar products). Posting
  alerts stay consent-based. A future newsletter with sponsor slots is a commercial
  communication: separate opt-in, the word «Patrocinado», easy unsubscribe.
- **Cookies (LSSI art. 22.2 and AEPD guide [S39])**: today only strictly necessary Supabase session
  cookies, and the cookie policy says so; no banner needed. `localStorage`/`sessionStorage` used
  for features the user asked for (Encaje profiles, BYOK key) are also strictly necessary.
- **[R]** If any non-essential cookie or device storage is ever added (analytics, embedded video,
  pixels): the AEPD banner rules apply (reject at the same level as accept in the first layer,
  granular, no pre-ticked boxes, as easy to withdraw). Prefer server-side aggregate counters,
  which read nothing from the device (`04` §6) **[?]** confirm with the guide.

## 5. Processors and international transfers

| Provider                         | Role for Path                                          | Transfer risk              | Action                                                                                                                                                        |
| -------------------------------- | ------------------------------------------------------ | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase                         | Database and auth (EU region)                          | US company, sub-processors | Accept the DPA in the dashboard; list sub-processors link in the policy                                                                                       |
| Vercel                           | Hosting, CDN, functions                                | US; edge nodes worldwide   | Accept the DPA; keep functions in an EU region                                                                                                                |
| Resend                           | Magic links, alerts                                    | US                         | Accept the DPA; check if an EU sending region exists **[?]**                                                                                                  |
| **GitHub (Microsoft)**           | Runs `cw-alerts`, which reads emails from the database | US                         | **Missing from the privacy policy.** Add it, check which GitHub DPA covers a personal account **[?]**, or move the alert job to a Supabase scheduled function |
| Google Search Console            | Aggregate search data                                  | No personal data of users  | None                                                                                                                                                          |
| AI providers (BYOK)              | Not Path's processors: the user's own contract         | User's choice              | Keep the current explanation; add art. 50 label (§7); see the Gemini terms issue (§7)                                                                         |
| Payment provider (future)        | Processor and, for fraud, independent controller       | Depends                    | Prefer an EU-established entity; list it                                                                                                                      |
| Inbox for `/contribuir` (future) | Processor                                              | Depends                    | Prefer an EU provider                                                                                                                                         |

Transfers to the US rely on the EU-US Data Privacy Framework or standard contractual clauses;
the policy should name the mechanism per provider **[?]**.

## 6. DPIA (EIPD)

- **[E]** Not clearly mandatory today: no special categories, no large-scale monitoring, CV
  processing happens on the user's device. The AEPD list treats processing of vulnerable people
  (minors) as a risk criterion; with a second criterion a DPIA becomes mandatory **[?]**.
- **[R]** Write a two-page DPIA now (it doubles as the RAT rationale) and a **full DPIA before the
  community and peer practice launch** (user-generated content, contact between users, 16-17 year
  olds reading, reports and sanctions).

## 7. AI Act (Reglamento de IA)

| Topic                              | What applies                                                                                                                                                               | Action                                                                                                        |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Práctica con IA, Revisar CV (BYOK) | Art. 50: people must be told they interact with an AI system, from 2026-08-02 [S37]                                                                                        | Persistent label «Estás hablando con una IA (modelo de tu proveedor)» on both tools; say outputs may be wrong |
| Encaje (rules engine, on device)   | Deterministic rules written by people; probably not an "AI system" under the Commission's definition guidance **[?]**; used by the candidate, not for selecting candidates | Describe it as «reglas» not «IA» in copy; keep it out of any employer product                                 |
| Anything for employers             | Annex III point 4: AI used for recruitment or selection, **including placing targeted job adverts**, is high-risk from 2027-12-02 [S37]                                    | Red line (see bottom line). Sponsored items are shown by page context, never by AI profiling                  |
| AI literacy (art. 4)               | Softened to "take measures" by the Omnibus [S37]                                                                                                                           | One page for collaborators: what the AI tools do, limits, no personal data into agents                        |
| Path's own dev agents              | Not a product feature; GDPR still applies to any personal data they see                                                                                                    | Agents never see production data (`06`, `14`)                                                                 |

**Gemini terms and BYOK [?]:** Google's terms say developers must use only paid services when
making API clients available to users in the EEA, while EEA free-tier data already gets the
paid-service data treatment [S15]. Path is the client and the user brings a key that may be on
the free tier. Ask the lawyer (or Google) whether Path must tell EEA users to use a paid key, or
show a notice, for the Gemini option.

## 8. Digital Services Act (community and submissions)

- **[F]** Once users post questions and answers that the public can read, Path is an online
  platform. As a micro or small enterprise it is exempt from the platform-specific duties
  (arts. 20-28, except 24(3)) [S38].
- **[F]** Hosting duties still apply [S38]: single point of contact for authorities (art. 11) and
  users (art. 12), terms that explain moderation (art. 14), a notice-and-action mechanism
  (art. 16), a statement of reasons to the affected user for each restriction (art. 17),
  notification of suspected crimes threatening life or safety (art. 18).
- **[R]** Build these into the community MVP from day one (report button, reasoned decisions
  stored in `moderation_actions`, a public contact email) and voluntarily follow the
  minors-protection and advertising-transparency practices even though exempt. The Spanish
  Digital Services Coordinator should be confirmed **[?]** (CNMC is expected).

## 9. Accessibility

- **[F]** Ley 11/2023 applies accessibility requirements to e-commerce services from 2025-06-28;
  the directive exempts microenterprises providing services [S40] **[?]** confirm the Spanish text.
- **[R]** Do not rely on the exemption: universities and public bodies (likely partners) expect
  WCAG 2.1/2.2 AA. Publish an accessibility statement at launch and reconsider decision 011 (a
  visible pause control on the moving hero and logo wall is cheap and removes a known gap).

## 10. Intellectual property and third-party content

| Content                                | Risk                                                                                                                                  | Rule                                                                                                                             |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Firm names                             | Low: naming a firm to inform is a fair, descriptive use                                                                               | Keep, factual, no implied endorsement                                                                                            |
| **Firm logos (38 on the home)**        | Medium: logos are trademarks and designs; a wall of logos suggests partnership; the heading claims analysis that is true for 16 of 38 | **[R]** Replace with names in text, or keep only logos of firms that gave written permission (later: paying partners, labelled)  |
| Salary data                            | Facts are free; tables from paid reports may have copyright or database rights                                                        | Quote ranges with attribution and a link; never copy whole tables; short quotation is allowed for analysis (LPI art. 32) **[?]** |
| Postings                               | API terms (attribution, intervals) encoded in `cw-sources`                                                                            | Title, link and source only, as today                                                                                            |
| Guides written by friends              | Copyright belongs to the author unless assigned                                                                                       | Written contributor agreement: licence to Path including commercial use, moral right to be named (`08`)                          |
| Community posts                        | Users keep copyright                                                                                                                  | Terms grant Path a licence to host and display; no employer reviews or named accusations (defamation risk)                       |
| Existing CC BY-SA content and MIT code | Licences already granted cannot be withdrawn for what was published                                                                   | Going private does not change past grants; the new licence applies to new content only (`16`, D3)                                |

## 11. Launch checklist (privacy and compliance)

1. Identity in legal notice and privacy policy; remove "sin ánimo de lucro" when it stops being true.
2. Processor list complete (GitHub added), transfer mechanism named.
3. `docs/legal/rat.md` and a two-page DPIA committed (private repo).
4. Breach runbook (`06` §6) and a breach register (even for incidents not notified).
5. AI labels on Práctica con IA and Revisar CV.
6. Logo wall replaced or permissions on file.
7. Contact email for users and authorities on `/legal/aviso-legal` (DSA art. 12 ready).
8. Accessibility statement page.
9. `/contribuir` stops depending on public GitHub issues (repo going private).
10. Footer copy: no "código abierto" once private; «sin anuncios» rephrased before any sponsorship.

## 12. Questions for the lawyer (one session, prepared)

1. Can a pre-revenue site run by a natural person publish the LSSI identity without a home address? What do we publish once there is sponsorship income?
2. Are posting alerts a service email (contract) or a commercial communication? Is our consent design enough?
3. Is a DPIA mandatory today (16-17 year olds + matching on device)? And for the community with 16-17 readers?
4. Retention period for consent records and moderation decisions.
5. GitHub as processor for a personal account: which terms apply, or should the job move to the EU?
6. Gemini terms: what must Path do for EEA users who bring a free-tier key?
7. Is Encaje an "AI system" under the AI Act? Any duty if a sponsor pays to appear on an industry page where Encaje also shows postings?
8. Sponsored labels: exact wording under the Ley General de Publicidad and LSSI art. 20.
9. Logos and firm names: what is safe on industry pages and in social media posts?
10. Contributor agreement for friends and reviewers: licence or assignment, and how to credit them.
11. Community: what must the terms say to cover DSA arts. 14-17 and Spanish defamation risk?
12. Accessibility: does the microenterprise exemption apply to a site that sells placements to employers?

Free or cheap routes to this session: the university's legal clinic (clínica jurídica), the
incubator or entrepreneurship office of the university, the Chamber of Commerce PAE advice
service, and the Colegio de Abogados' free first consultation programmes where they exist **[?]**.
