# 10. Scaling, providers and costs

Legend and sources: `sources.md`. Prices are USD list prices on 2026-12-02 and **volatile**; EUR
figures use about 0.9 EUR per USD **[E]**.

## Bottom line

- **[F]** Zero cost holds only while Path is non-commercial: Vercel Hobby forbids commercial use
  [S1][S2]. The first sponsorship or paid service means Vercel Pro (USD 20/month [S3]) or a move.
- **[F]** The first limit Path will actually hit is **email, not hosting**: Resend Free allows
  100 emails a day [S7], shared by magic links and alerts, and the alerts job sends at most 90 per
  run on Mondays only (ADR-005, workflow). With roughly **80-90 alert subscribers** the weekly
  digest stops reaching everyone.
- **[F]** Going private turns GitHub Actions into a budget: about 2,000 standard minutes a month on
  Free, 3,000 on Pro [S4]; last week's pace was about 2,150 minutes in seven days [S47].
- **[E]** Realistic monthly running costs: **EUR 0** non-commercial; **EUR 40-50** at the first
  revenue; **EUR 60-80** at 10,000 monthly visitors; **EUR 200-320** at 100,000.

## 1. When each free tier breaks

| Provider       | Limit that matters                                             | Path's usage today [E]                     | Breaks at [E]                                                                   | Action                                                                                                        |
| -------------- | -------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Vercel Hobby   | Non-commercial only [S1]                                       | Non-commercial                             | **First revenue or sponsorship**                                                | Vercel Pro, or test OpenNext on Cloudflare as an alternative first (`06` §8)                                  |
| Vercel Hobby   | 100 GB transfer, 1M invocations, 4 h CPU a month [S1]          | Mostly static pages                        | ~50,000-100,000 monthly visitors                                                | Keep pages static; cache `/ofertas` data                                                                      |
| Resend Free    | 100/day, 3,000/month [S7]                                      | Alerts off; magic links only               | **~80-90 alert subscribers** (Monday-only digest), or ~3,000 emails/month       | Spread digests over five weekdays by user, then Resend Pro (USD 20, 50k/month) at ~300 subscribers            |
| Supabase Free  | No backups [S6]                                                | No backups                                 | **Now** (launch)                                                                | Own encrypted weekly dumps (`04` §4); Pro at first revenue                                                    |
| Supabase Free  | 500 MB DB, 5 GB egress, 50k MAU, paused after 7 idle days [S5] | Small                                      | Egress first, around 20,000-50,000 visitors if `/ofertas` queries on every view | Cache postings at the edge (revalidate every few hours)                                                       |
| GitHub Actions | ~2,000 (Free) / ~3,000 (Pro) min/month for private repos [S4]  | ~9,000 min/month at last week's pace [S47] | **The day the repo goes private**                                               | CI diet (brief 01): path filters, cancel superseded runs, Lighthouse nightly, heavy e2e only on PRs to `main` |
| Domain         | `.app` renewal                                                 | Free year via Student Pack                 | ~November 2027                                                                  | Auto-renew; budget about EUR 15-20 a year **[?]**                                                             |

## 2. Cost scenarios

Assumptions **[E]**: accounts = 20 % of monthly visitors; half of accounts subscribe to alerts; an
alert subscriber gets ~3 digests a month; 2 magic links per account a month; a newsletter (if
launched) goes to 30 % of visitors who opt in, 4 issues a month.

| Item                  | 1,000 visitors/month                        | 10,000                      | 100,000                                               |
| --------------------- | ------------------------------------------- | --------------------------- | ----------------------------------------------------- |
| Accounts / alert subs | 200 / 100                                   | 2,000 / 1,000               | 20,000 / 10,000                                       |
| Emails a month        | ~700                                        | ~7,000 (+12,000 newsletter) | ~70,000 (+120,000 newsletter)                         |
| Hosting               | Hobby EUR 0 (non-commercial) or Pro ~EUR 18 | Pro ~EUR 18                 | Pro + usage ~EUR 40-90                                |
| Database              | Free EUR 0, or Pro ~EUR 23 for backups      | Pro ~EUR 23                 | Pro + small compute + egress ~EUR 40-65               |
| Email                 | Free EUR 0                                  | Pro ~EUR 18                 | Pro + overage ~EUR 110-135 (or a cheaper EU provider) |
| Uptime / errors       | Free tiers                                  | Free tiers                  | ~EUR 0-30                                             |
| CI                    | Within plan after the diet                  | Within plan                 | ~EUR 0-20 overage                                     |
| Domain                | ~EUR 1.5/month equivalent                   | same                        | same                                                  |
| **Total**             | **EUR 0 (non-commercial) / ~EUR 43**        | **~EUR 60-80**              | **~EUR 200-320**                                      |

Not included: Google AI Pro and model credits for development (`14`), trademark, gestor. BYOK
means AI usage by students costs Path nothing at any scale.

## 3. Providers by phase

| Capability      | Now (free)                              | First revenue                  | 10k+ visitors                                                        | Exit option (avoid lock-in)                                    |
| --------------- | --------------------------------------- | ------------------------------ | -------------------------------------------------------------------- | -------------------------------------------------------------- |
| Web hosting     | Vercel Hobby                            | Vercel Pro                     | Vercel Pro                                                           | OpenNext on Cloudflare Workers [S8] or a small EU VPS          |
| Database + auth | Supabase Free (EU)                      | Supabase Pro                   | Supabase Pro, bigger compute                                         | Postgres dump restores anywhere; auth users exportable **[?]** |
| Email           | Resend Free                             | Resend Free → Pro at ~300 subs | Resend Pro or an EU provider                                         | One small sending adapter in `cw-alerts` and the web app       |
| Jobs / queues   | GitHub Actions cron                     | Same                           | Supabase scheduled functions or a Postgres queue                     | Plain SQL + small Rust binaries                                |
| File storage    | None needed                             | None                           | Supabase Storage (if CV examples, images)                            | S3-compatible API                                              |
| Search          | Palette over the catalogue              | Same                           | Static index for guides (Pagefind) + Postgres full-text for postings | Both self-contained                                            |
| Analytics       | Server-side daily counters (`04` §6)    | Same + Search Console          | Same                                                                 | Own data                                                       |
| Uptime / errors | Free external uptime check, Vercel logs | Same                           | Error tracker with EU region and PII scrubbing                       | Standard SDKs                                                  |
| Support         | One shared inbox (EU provider)          | Same + FAQ                     | Help centre pages + canned replies                                   | Email                                                          |
| Payments        | None                                    | Invoice + transfer (B2B)       | Merchant of record or Stripe for B2C                                 | Export customers and invoices                                  |
| Repo and CI     | GitHub (private, Pro via Student Pack)  | Same                           | Same; self-hosted runner if minutes bite                             | Weekly mirror to a second private remote                       |

## 4. Maintenance and on-call for a solo founder

- **Service level**: "best effort", published honestly in the terms; target 99.5 % monthly
  availability (Vercel and Supabase deliver more on their own).
- **Weekly (30-45 min, Monday)**: job health, inbox, dependency PRs (grouped), uptime report.
- **Monthly**: restore drill, link check report, review costs against this table, rotate one
  secret on a schedule.
- **Per release of Next.js or Supabase majors**: an agent upgrade brief with the full test suite
  as the contract; never during exam weeks or launch weeks.
- **No pager**: email alerts only; the runbook (`06` §6) says what can wait until morning (most
  things) and what cannot (data exposure: act within the hour, AEPD clock is 72 hours).

## 5. What to decide and when

| Decision                                       | Trigger                                         | Recommendation                                                                   |
| ---------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------- |
| Vercel Pro vs Cloudflare                       | First signed sponsorship                        | Vercel Pro (zero migration risk); keep a Cloudflare spike documented as the exit |
| Supabase Pro                                   | First revenue, or 500 accounts, whichever first | Yes (backups and no pausing are worth EUR 23)                                    |
| Resend Pro vs spreading digests                | 80 alert subscribers                            | Spread over weekdays first (free); Pro at ~300 subscribers                       |
| GitHub Pro (Student Pack) for the private repo | Before going private                            | Confirm the Student Pack gives Pro and its 3,000 minutes **[?]**                 |
