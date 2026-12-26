# 16. Open decisions

Each decision: options, recommendation, what unblocks it, deadline. Write your answer under
"Decision" and move it to `docs/decisions.md` once taken. **Urgent this week: D1, D2, D4, D5.**

**Default rule (`18-operating-system.md` §1): a decision with no answer by its deadline adopts
the recommended option.** Trigger-based decisions adopt it when the trigger happens.

Already decided by Pablo on 2026-12-02 (recorded here for context): sustainable own business, no
investors; budget EUR 0-20 a month on top of Google AI Pro; friends help with social media and
consulting guides; repo private, website free to read; firms may pay if labelled and separate;
faceless brand; launch January-February 2027.

---

## D1. Launch scope (urgent)

- **Options**: (a) index all seven industries; (b) index only reviewed guides (consultoría at
  launch; banca and big law when reviewed), others visible on the site but `noindex`; (c) hide
  unfinished industries completely.
- **Recommendation**: **(b)**, with an honest status line on unfinished hubs («Guía en
  preparación: estos capítulos aún no tienen revisión profesional»). This revisits your earlier
  "no coming-soon labels" choice, which was explicitly "until any public launch".
- **Unblocks**: brief 03, the content priorities, the launch message.
- **Deadline**: 8 Dec. **Decision**: **(b)** adopted 2026-12-03 (delegated to orchestrator).

## D2. Licence for new content (urgent)

- **Options**: (a) keep CC BY-SA 4.0; (b) CC BY-NC-SA 4.0 (students and clubs may share and
  adapt; academies and competitors may not resell); (c) all rights reserved, free to read.
- **Recommendation**: **(b)** for content written from now on, plus a contributor licence that
  lets Path use contributions commercially. Content already published under CC BY-SA stays under
  it (licences granted cannot be withdrawn).
- **Unblocks**: friends start writing; the private-repo switch; the terms page.
- **Deadline**: before friends write (9 Dec). **Decision**: **(b)** adopted 2026-12-03 (delegated to orchestrator).

## D3. Code licence after going private

- **Options**: (a) keep the MIT `LICENSE` file; (b) replace it with a proprietary notice from the
  switch date.
- **Recommendation**: **(b)**. Copies already made under MIT stay MIT; that is fine.
- **Unblocks**: brief 02. **Deadline**: with the switch (week 2). **Decision**: **(b)** applied 2026-12-26 (proprietary `LICENSE`, `package.json` `UNLICENSED`, `content/LICENSE` updated for D2, `README.md` updated).

## D4. Identity in the legal texts (urgent)

- **Options**: (a) Pablo as a natural person: real name, NIF, contact email (address per lawyer's
  advice); (b) postpone launch until an SL exists; (c) publish without identity (not compliant).
- **Recommendation**: **(a)**, with a dedicated contact address on the domain, and the "sin
  ánimo de lucro" wording removed once sponsorship is sought.
- **Unblocks**: brief 04, public launch. **Deadline**: 15 Dec. **Decision**: **(a)** adopted 2026-12-03 (texts drafted with `content/legal/controller.ts` placeholders for Pablo's real name, NIF, and address).

## D5. How friends take part (urgent)

- **Options**: (a) volunteer collaborators without equity, with a written IP licence and credit;
  (b) equity now (needs an SL and a shareholders' agreement); (c) paid per piece later.
- **Recommendation**: **(a)** now. Revisit equity only if someone sustains 5+ hours a week for
  three months; then an SL with vesting (4 years, 1-year cliff).
- **Unblocks**: consulting writing, social media. **Decision**: **(a)** adopted 2026-12-03 (delegated to orchestrator; written confirmation from friends still owned by Pablo).

## D6. Name and trademark

- **Options**: (a) keep "Path" and file a Spanish mark in class 41 (about EUR 130-150 [S44]);
  (b) keep "Path" without filing; (c) rename before launch if the search shows conflicts.
- **Recommendation**: search first (free). If clean for education and job services, **(a)** in
  late January; if not, **(c)** before any spend on brand materials.
- **Unblocks**: launch push. **Deadline**: search by 8 Dec; filing by 9 Feb. **Decision**: _pending_

## D7. Hosting once commercial

- **Options**: (a) Vercel Pro (USD 20/month) at first revenue [S3]; (b) move to Cloudflare Workers
  with OpenNext now [S8]; (c) stay on Hobby (not allowed once commercial [S1]).
- **Recommendation**: **(a)**, and keep a documented Cloudflare spike as the exit.
- **Unblocks**: first sponsorship. **Deadline**: first signed deal. **Decision**: _pending_

## D8. Supabase Pro

- **Options**: at first revenue; at 500 accounts; never (self-managed backups only).
- **Recommendation**: first revenue or 500 accounts, whichever comes first.
- **Deadline**: trigger-based. **Decision**: _pending_

## D9. What code may go to non-EU AI providers

- **Options**: (a) app code and docs may go to DeepSeek/Z.ai; legal docs and partner contracts
  never; (b) only Google models touch the private repo; (c) everything allowed.
- **Recommendation**: **(a)** (`14` §6).
- **Unblocks**: brief 01 deny-lists. **Deadline**: 8 Dec. **Decision**: **(a)** adopted 2026-12-03 (delegated to orchestrator).

## D10. Measuring traffic

- **Options**: (a) server-side daily counters in Postgres, no device access; (b) a cookieless
  third-party tool; (c) nothing until later.
- **Recommendation**: **(a)** plus Search Console.
- **Unblocks**: brief 06. **Deadline**: before launch. **Decision**: **(a)** adopted 2026-12-03 (delegated to orchestrator).

## D11. Alerts sending at scale

- **Options**: (a) spread digests over five weekdays on Resend Free, Resend Pro at ~300
  subscribers [S7]; (b) switch to an EU provider with a larger free daily allowance (new vendor);
  (c) daily digests.
- **Recommendation**: **(a)**.
- **Unblocks**: brief 07, `ALERTS_LIVE`. **Deadline**: before launch. **Decision**: **(a)** adopted 2026-12-03 (delegated to orchestrator).

## D12. Contact inbox once GitHub issues are private

- **Options**: (a) a free mail-forwarding service on the domain to your inbox; (b) a free mailbox
  from an EU provider; (c) a form that writes to `submissions` (needs moderation).
- **Recommendation**: **(a)** now, **(c)** in phase D.
- **Unblocks**: brief 03 (`/contribuir`), brief 04 (DSA contact point). **Deadline**: week 2.
  **Decision**: **(a)** adopted 2026-12-03 (`NEXT_PUBLIC_CONTACT_EMAIL` env var with safe fallback).

## D13. Logo wall

- **Options**: (a) replace with firm names in text («Empresas de cada industria»); (b) keep logos
  and ask each firm for permission; (c) keep as is.
- **Recommendation**: **(a)** now; logos later only for partners who agree in writing, labelled.
- **Unblocks**: brief 03. **Deadline**: week 2. **Decision**: **(c)** decided by Pablo 2026-12-03 (restored the four-row scrolling SVG logo wall with the non-affiliation disclaimer «Path no está afiliado a ninguna de ellas.»).

## D14. Sponsorship policy

- **Options**: approve the editorial firewall in `11` §3 as written; edit it; postpone.
- **Recommendation**: approve now, publish when the first pilot starts.
- **Unblocks**: employer pilots (April). **Deadline**: March. **Decision**: approved 2026-12-03 (editorial firewall live at `/legal/patrocinio`).

## D15. Community launch timing

- **Options**: (a) after the 2027 season (December 2027) with full DPIA and moderation tools;
  (b) spring 2027 with a minimal Q&A; (c) never.
- **Recommendation**: **(a)**. The low-risk community (clubs directory, events) comes in phase D.
- **Deadline**: revisit in July 2027. **Decision**: _pending_

## D16. BYOK with Gemini for EEA users

- **Options**: (a) keep as is; (b) recommend a paid Gemini key in the tool's copy; (c) remove the
  Gemini option until the terms question is answered.
- **Recommendation**: ask the lawyer (`05` §7); meanwhile **(b)**.
- **Deadline**: before launch. **Decision**: **(b)** adopted 2026-12-03 (recommend paid Gemini key in BYOK/privacy copy pending lawyer check).

## Checks (not decisions, but block other work)

- Which Google plan you have (AI Pro or AI Plus) and what `agy` offers on it (`14`).
- GitHub Pro through the Student Pack and its Actions allowance [S4].
- Spanish Digital Services Coordinator and accessibility exemption wording (`05`).
