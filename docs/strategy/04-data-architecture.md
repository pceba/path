# 04. Data architecture and data management

Legend and sources: `sources.md`. Current schema: `supabase/migrations/` (eight migrations, six
tables: `profiles`, `consents`, `saved_items`, `applications`, `alert_subscriptions`,
`postings`), RLS on all of them with pgTAP tests in CI [S50].

## Bottom line

- **[F]** The current base is sound for a solo project: RLS everywhere, tested; no service-role key
  in the web app; deletion and export covered by a guard test; the CV never reaches the server.
- **[F]** Three gaps matter before public launch: **no backups at all** on the free plan [S6],
  **no staging environment** (preview deployments and local dev have nowhere safe to point), and
  **GitHub Actions reads user emails** to send alerts, which makes GitHub a processor that the
  privacy policy does not list [S49].
- **[R]** Keep curated reference data in git (YAML/MDX reviewed by PR). Put in Postgres only what
  users or partners write and what machines write at volume. No CMS until more than three
  non-technical writers contribute every week.

## 1. Target data model

Grouped by domain; **bold** tables exist today. Everything new gets RLS, a pgTAP test and an
entry in the export/delete guard (`src/lib/supabase/export.test.ts`) in the same PR.

| Domain             | Tables                                                                                                       | Notes                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Identity           | `auth.users` (Supabase), **`profiles`**, **`consents`** (append-only)                                        | Add `profiles.adult_declared_at` (18+ declaration for community features). Never store DNI or full birth date.      |
| Personal workspace | **`saved_items`**, **`applications`**, `application_events` (status history), **`alert_subscriptions`**      | `application_events` lets the tracker show history without editing rows in place.                                   |
| Opportunities      | **`postings`** (pipeline-written), `job_runs` (counts per run)                                               | Events, programmes and companies stay in git (`content/`, `config/`) for now.                                       |
| Organisations      | `organizations` (employer, club, university, kind, verified_at), `org_members` (user, org, role)             | Needed for clubs and employers that submit events or buy placements.                                                |
| Submissions        | `submissions` (kind: event, club, source, correction; payload jsonb; status; reviewer; decided_at)           | One inbox for everything outsiders propose. Approved items become a PR to `content/` (see §3).                      |
| Commerce           | `sponsorships` (org, placement, starts_on, ends_on, label, external_invoice_ref)                             | No card data ever. Invoices live in the payment provider or invoicing tool.                                         |
| Community          | `questions`, `answers`, `votes`, `reports`, `moderation_actions`, `user_restrictions`                        | Phase 4 only. `moderation_actions` doubles as the DSA statement-of-reasons record (`05-privacy-and-compliance.md`). |
| Peer practice      | `practice_profiles` (18+), `practice_requests`, `practice_sessions`                                          | Email revealed only after mutual acceptance (product map §7).                                                       |
| Platform           | `admin_roles`, `audit_log` (append-only), `feature_flags`, `announcements`, `gdpr_requests`, `metrics_daily` | See `09-admin-system.md`. `metrics_daily` holds aggregate counters only (no user id, no IP).                        |

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : has
  AUTH_USERS ||--o{ CONSENTS : gives
  AUTH_USERS ||--o{ APPLICATIONS : tracks
  APPLICATIONS ||--o{ APPLICATION_EVENTS : history
  AUTH_USERS ||--o{ SAVED_ITEMS : saves
  AUTH_USERS ||--o{ ALERT_SUBSCRIPTIONS : subscribes
  CONSENTS ||--o{ ALERT_SUBSCRIPTIONS : authorises
  AUTH_USERS ||--o{ ORG_MEMBERS : belongs
  ORGANIZATIONS ||--o{ ORG_MEMBERS : has
  ORGANIZATIONS ||--o{ SUBMISSIONS : proposes
  ORGANIZATIONS ||--o{ SPONSORSHIPS : buys
  AUTH_USERS ||--o{ QUESTIONS : asks
  QUESTIONS ||--o{ ANSWERS : receives
  ANSWERS ||--o{ REPORTS : flagged
  REPORTS ||--o{ MODERATION_ACTIONS : resolved_by
  AUTH_USERS ||--o{ AUDIT_LOG : acts
```

## 2. Environments

| Environment | Database                                               | Web                        | Data                          | Who                 |
| ----------- | ------------------------------------------------------ | -------------------------- | ----------------------------- | ------------------- |
| Local       | Staging project (Pablo's laptop has no Docker)         | `next dev` / `next start`  | Synthetic seed only           | Pablo, agents       |
| CI          | Ephemeral `supabase start` (already in `supabase-rls`) | `next build` + Playwright  | `supabase/seed.sql`           | GitHub Actions      |
| Staging     | **Second free Supabase project (EU)** [S5]             | Vercel preview deployments | Synthetic seed, test accounts | Pablo, beta testers |
| Production  | Current Supabase project                               | Vercel production          | Real                          | Everyone            |

**[R]** Rules: production credentials never on the laptop or in agent sessions; staging gets its
own keys in Vercel's preview environment; the staging project is kept awake by the existing
keep-alive job (free projects pause after a week [S5]). Agents only ever see staging.

### Migrations

1. Write the migration and its pgTAP test in the same PR (as today).
2. CI resets a local database and runs the tests (`supabase-rls`, as today).
3. A manual workflow `db-deploy` applies migrations to **staging**, then (second run, GitHub
   environment with Pablo's approval) to **production**. Today migrations are applied by hand;
   that does not scale and leaves no record.
4. **Expand, then contract**: add the new column or table, ship code that uses it, remove the old
   one in a later migration. Destructive migrations keep needing Pablo's explicit approval (as
   with `study_year`).

## 3. Reference data: git, database or CMS

| Data                                                                      | Where                                      | Why                                                                                             |
| ------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Guides, chapters, sources, claims ledger                                  | Git (MDX, `meta.ts`, YAML)                 | Reviewed by PR, versioned, rendered statically (free CDN), diffable for fact-checks             |
| Industries, companies, logos, programme windows, events, resources, rules | Git (YAML in `config/`, `content/`)        | Low volume (tens to hundreds of rows), curated, embedded in the WASM engine or the static build |
| Postings                                                                  | Postgres                                   | Machine-written daily, high churn, filtered at runtime                                          |
| Anything a user or partner writes                                         | Postgres                                   | Needs RLS, moderation, deletion                                                                 |
| Partner proposals (events, clubs, corrections)                            | Postgres `submissions`, then a PR into git | One inbox; git stays the single source for published reference data                             |

**[R]** The submission-to-PR bridge: an admin approves a submission; a small script (run by an
agent or a manual workflow) turns the payload into a YAML change and opens a PR. Move events to
Postgres only when they pass about 50 new items a month, which also means a runtime page instead
of a static one.

**CMS:** not now. If friends who write guides struggle with git, start with a Google Docs
template that an agent converts into MDX plus a claims ledger (zero dependencies). Re-evaluate a
git-based editor (Keystatic or Decap) when there are more than three regular non-technical
writers; it would be a new dependency, so Pablo decides.

## 4. Backups and tested restore

Today: **none**. Supabase Free has no automatic backups and recommends `supabase db dump` with
off-site copies [S6].

| Step | What                                                                                                                                                                                                                | When                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| 1    | Weekly workflow: `supabase db dump` (schema + data, including the `auth` schema **[?]** check the flags) through the pooler URL, encrypted with `age` to a public key; private key only in Pablo's password manager | Before public launch   |
| 2    | Store the encrypted file as a workflow artifact (30-day retention) and copy the monthly one to Pablo's own drive. Optionally a free object store later (new vendor: ask)                                            | Before public launch   |
| 3    | Monthly **restore drill** in CI: start an empty local Supabase, restore the latest dump, run the pgTAP suite and row-count checks, record the result in `docs/ops/restore-log.md`                                   | First drill in January |
| 4    | On Supabase Pro: daily backups with 7-day retention [S5], keep the weekly own dump for vendor independence                                                                                                          | At first revenue       |

Targets: **RPO 7 days** on Free (1 day on Pro), **RTO 4 hours** (restore into a new project and
switch the env vars). Write both in the incident runbook (`06-security-and-resilience.md`).

## 5. Retention and deletion

| Data                             | Keep                                                                | Then                                                                                 |
| -------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Account and workspace            | While the account is active                                         | Deleted on request (`delete_my_account`)                                             |
| Inactive accounts                | 24 months without sign-in                                           | Warning email, deleted 30 days later                                                 |
| Consent records                  | Life of the account; then blocked for the limitation period **[?]** | Lawyer to confirm the period                                                         |
| Postings                         | Until expired; 6 months after expiry                                | Deleted                                                                              |
| Community posts                  | While the author's account exists                                   | Deleted with the account; others' replies kept, shown as «usuario eliminado» **[?]** |
| Moderation decisions and reports | 12 months after the decision                                        | Deleted                                                                              |
| `audit_log`                      | 24 months                                                           | Deleted                                                                              |
| Billing records (if a company)   | 6 years (commercial books) / 4 years (tax) **[?]**                  | Gestor to confirm                                                                    |
| Logs                             | Provider default; Path writes no emails, keys, tokens or bodies     | n/a                                                                                  |

**[R]** Implement inactivity deletion as a scheduled job before the first anniversary of real
accounts (November 2027 at the latest), and state it in the privacy policy from launch.

## 6. Observability without watching people

| Need                   | Tool                                                                                                                                | Personal data                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Is the site up?        | Free external uptime check every 5 minutes (new vendor: Pablo decides) plus the daily live smoke                                    | None                           |
| Errors                 | Start with Vercel runtime logs; add an error tracker with an EU region and PII scrubbing only if errors go unseen                   | Scrubbed                       |
| Are jobs healthy?      | `job_runs` table with counts per run (postings collected, emails sent), failure alerts by email                                     | Counts only                    |
| Is Path useful?        | `metrics_daily`: server-side counters per day and route group; DB counts (accounts, active alerts, applications updated in 30 days) | None (no IP, no id, no cookie) |
| What people search for | Google Search Console after indexing                                                                                                | Aggregate queries only         |

A server-side counter that reads nothing from the device is not a cookie and needs no consent
banner; confirm against the AEPD guide before shipping [S39] **[?]**.

## 7. What changes with payments and thousands of users

| Trigger                  | Change                                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| First revenue            | Supabase Pro (backups, no pausing) [S5]; Vercel Pro (commercial use) [S1]; `sponsorships` table; billing data stays in the provider         |
| 1,000 accounts           | Inactivity deletion job; `application_events`; indexes on `user_id` for every table; RLS policies written as `(select auth.uid())`          |
| 10,000 accounts          | Queue for emails (Postgres-based queue or the provider's batch API) instead of one job run; Resend Pro [S7]; static search index for guides |
| Community live           | Rate limits in Postgres per user and action; moderation tables; nonce-based CSP for community routes (ADR-006 revisit)                      |
| Payments by subscription | Webhook route with signature check and an idempotency table; never trust client-side "paid" flags                                           |
