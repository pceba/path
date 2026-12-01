# 09. Internal administration

Legend and sources: `sources.md`. Data model in `04-data-architecture.md`; security rules in
`06-security-and-resilience.md`.

## Bottom line

- **[R]** **Do not build an admin panel before there is something to administer.** Until the
  community or employer submissions exist, "admin" is git (PRs for content and YAML) plus
  Supabase Studio (read-mostly, MFA on the Supabase account) plus a few SQL functions.
- **[R]** When submissions or the community start, build a **thin custom `/admin`** inside the
  same Next.js app (five screens), behind Supabase Auth with MFA required at the database level.
  It is cheaper and safer than Retool-style tools, which would need broad database credentials
  held by a third party.
- **[R]** Every admin action writes to an append-only `audit_log`, enforced by the database, not by
  the UI.

## 1. What needs administering, and when

| Need                                 | Volume (first year) [E] | Phase               | Tool                                                               |
| ------------------------------------ | ----------------------- | ------------------- | ------------------------------------------------------------------ |
| Guides, chapters, sources, claims    | Weekly edits            | Now                 | Git PRs (agents + Pablo), CI checks (`07`)                         |
| Programme windows, events, companies | 10-50 changes a month   | Now                 | YAML via PR; weekly data round                                     |
| Postings                             | Thousands, automatic    | Now                 | Pipeline; manual hide via SQL function `hide_posting(id)`          |
| Employer/club submissions            | 5-30 a month            | From March 2027     | `/admin/submissions` (approve → PR)                                |
| GDPR requests                        | A few a year            | From launch         | Email + `gdpr_requests` table; most are self-service already       |
| Feature flags, announcements         | A few a month           | From launch         | `feature_flags`, `announcements` tables; edited in Studio at first |
| Sponsorships                         | 1-10 a season           | From September 2027 | `/admin/sponsorships`                                              |
| Community moderation                 | Unknown, could spike    | Phase 4             | `/admin/moderation` with report queue                              |
| User management                      | Rare (bans, deletions)  | Phase 4             | `/admin/users` (restrict, delete via the same SQL function)        |
| Internal metrics                     | Weekly look             | From launch         | `/admin/metrics` reading `metrics_daily` and DB counts             |

## 2. Roles and permissions

| Role         | Who                                  | Can                                                            | Cannot                                    |
| ------------ | ------------------------------------ | -------------------------------------------------------------- | ----------------------------------------- |
| `owner`      | Pablo                                | Everything below, manage roles, flags, sponsorships            | Bypass the audit log                      |
| `editor`     | Friend writing guides                | Approve event/club submissions, edit announcements             | See users' data, moderate, change roles   |
| `moderator`  | Trusted 18+ collaborator             | Resolve reports, restrict accounts (with a reason), hide posts | Delete accounts, see emails, change flags |
| `support`    | Pablo at first                       | Read GDPR requests, mark them done                             | Edit content                              |
| Service jobs | GitHub Actions / scheduled functions | Narrow SQL functions only                                      | Interactive access                        |

Stored in `admin_roles (user_id, role, granted_by, granted_at)`; checked in RLS policies, never
only in the UI.

## 3. Strong authentication and audit

- **MFA**: Supabase Auth TOTP for every account with a role; RLS policies on admin tables require
  `auth.jwt() ->> 'aal' = 'aal2'` **[?]** confirm the claim name in the current Supabase docs.
- **Sessions**: admin routes in their own route group, `noindex`, shorter session, no caching.
- **Audit log**: `audit_log (id, at, actor_id, role, action, target_table, target_id, reason,
before jsonb, after jsonb)`, insert-only (no update/delete grants, not even for the owner role
  through the API); written by triggers on admin-managed tables so a forgotten UI call cannot
  skip it. Retention 24 months (`04` §5).
- **Reasons required**: any restriction of a user or removal of content needs a reason chosen from
  a list plus free text; that text becomes the DSA statement of reasons sent to the user
  (`05` §8).
- **No service role in the browser**: admin pages call server actions that run as the signed-in
  admin under RLS; the service role stays in scheduled jobs only.

## 4. Build vs buy

| Option                          | Cost                     | Fit                                                             | Risk                                                                                                                                       | Verdict                                       |
| ------------------------------- | ------------------------ | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| Git + Supabase Studio           | EUR 0                    | Content and occasional data fixes                               | Studio is full power: one mistake edits production. Mitigate: MFA, use SQL functions for common fixes                                      | **Now**                                       |
| Custom `/admin` in the Next app | Agent time only          | Exactly our workflows, same auth, RLS, audit log, design system | Must be built and tested like any feature                                                                                                  | **From the first submissions**                |
| Retool / Appsmith / similar     | Free tiers exist **[?]** | Quick CRUD screens                                              | Needs database credentials with broad rights stored by a third party (often US); weak fit with RLS-first design; another vendor in the RAT | No                                            |
| Headless CMS (Sanity, Payload…) | Free tiers / self-host   | Rich editing for non-technical writers                          | Second source of truth next to git; migration of MDX; new dependency                                                                       | No; revisit a git-based editor only (`04` §3) |
| Moderation SaaS                 | Paid                     | Spam/toxicity scoring                                           | Sends user content to a third party                                                                                                        | Not at Path's scale                           |

## 5. Screens (when built)

1. **Inbox** (`/admin`): counts of pending submissions, open reports, GDPR requests, failed jobs.
2. **Submissions**: list, detail, approve (creates the PR or the row), reject with reason.
3. **Moderation** (phase 4): report queue ordered by severity; hide, restrict, dismiss; history per
   user; DSA reason templates.
4. **Flags and announcements**: toggle flags per environment; schedule a site banner.
5. **Metrics**: weekly table from `metrics_daily` and DB counts; no per-user drill-down.

Each screen ships with Playwright specs (including an axe pass) and pgTAP tests proving a normal
user cannot reach the data.

## 6. Feature flags

Start with a `feature_flags (key, enabled, environments text[], note, updated_by, updated_at)`
table read server-side and cached for a minute, plus environment variables for flags that must
exist at build time. Name flags after the user-facing capability (`community_questions`,
`sponsored_events`, `alerts_send`). The existing `ALERTS_LIVE` repository variable is the model:
a single switch, documented, off by default.

## 7. Operational checklists (written before they are needed)

- **Weekly (30 minutes)**: inbox empty or triaged; job runs healthy; one restore log entry a month;
  data round report approved.
- **On a GDPR request**: verify the email owns the account (reply from the account address); act
  within one month; log it; most rights are self-service (export, delete) and the reply can point
  there.
- **On a report about a minor at risk or a crime threatening life or safety**: escalate to the
  authorities (DSA art. 18), preserve evidence, restrict the account, inform Pablo immediately.
