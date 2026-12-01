# 06. Security and resilience

Legend and sources: `sources.md`. Baseline: `docs/audit/security.md` (wave 4), ADR-006 (static CSP
with `'unsafe-inline'` scripts), `e2e/security.spec.ts`, pgTAP RLS suite in CI [S50].

## Bottom line

- **[F]** Strong start for a six-day-old product: RLS on every table with tests, a guard that new
  tables cannot skip RLS, export/delete coverage test, strict CSP `connect-src` (keys can only
  leave to the three AI hosts), security headers asserted in e2e, no service-role key in the web
  app, logs without emails or keys. The unsubscribe flow now posts through a server action.
- **[F]** Gaps that matter at launch: no CAPTCHA or app-level rate limit on magic-link sign-in
  (email bombing and Resend's 100/day cap [S7] can be exhausted by a script), GitHub Actions pinned
  by tag not by commit, no Dependabot, no secret scanning once the repo is private (GitHub's
  free secret scanning and push protection are for public repos), no backups (`04`), no incident
  runbook, and a `SUPABASE_SERVICE_ROLE_KEY` shared by every job.
- **[R]** Treat the move to a private repo as a security change: add the free scanners in CI
  (gitleaks, osv-scanner, cargo-deny), Dependabot, SHA-pinned actions and per-workflow secrets.
- **[R]** The biggest new risk is not attackers; it is **AI agents with too much access**. Agents
  get staging credentials only, cannot read `.env*`, cannot push to `main`, and treat everything
  they fetch from the web as data.

## 1. Threat model

| Asset                            | Threats                                                                              | Current controls                                            | Gap / action                                                                                                                | When             |
| -------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| User accounts (email, workspace) | Account takeover via email; enumeration; mass sign-up; email bombing via magic links | Magic link only; Supabase auth limits; RLS                  | CAPTCHA (Cloudflare Turnstile is free; Supabase supports it) on `/entrar`; per-IP limit in Vercel firewall rules            | Launch           |
| Database                         | RLS mistake exposes rows; service key leak                                           | pgTAP RLS tests; guardrail test; key only in Actions        | Separate secrets per workflow; least-privilege role for the pipeline (`04`); restore drills                                 | Launch           |
| BYOK keys in the browser         | XSS reads `sessionStorage`; malicious dependency                                     | CSP limits exfiltration hosts; React escaping; no user HTML | Dependency scanning; nonce/hash CSP for any route that renders user content (ADR-006 revisit)                               | Before community |
| CV text                          | Leaves the device                                                                    | WASM on device; e2e asserts no upload                       | Keep the e2e as a release gate                                                                                              | Ongoing          |
| Alerts pipeline                  | Leaks emails in public logs; sends to wrong people                                   | Counts-only logs; `ALERTS_LIVE` guard; dry runs             | Private repo reduces log exposure; keep `--preview` demo-only                                                               | Ongoing          |
| Source code and CI               | Malicious action or npm/crate; stolen token; secrets in commits                      | Lockfiles; `contents: read` permissions                     | SHA-pinned actions, Dependabot, gitleaks pre-commit + CI, osv-scanner, cargo-deny, `npm ci --ignore-scripts` where possible | Week 1           |
| Admin panel (future)             | Stolen admin session; insider misuse                                                 | n/a                                                         | MFA (Supabase TOTP, AAL2 checked in RLS), `admin_roles`, append-only `audit_log`, no service role in the browser            | With admin       |
| Community (future)               | Spam, harassment, grooming of 16-17 year olds, doxxing, defamation, stored XSS       | n/a                                                         | 18+ to post, no DMs, rate limits in Postgres, first-post review, report flow, nonce CSP, Markdown subset rendered safely    | Phase 4          |
| Payments (future)                | Fake "paid" state; webhook forgery; refund abuse                                     | n/a                                                         | Use a hosted checkout; verify webhook signatures; idempotency table; never store card data                                  | With payments    |
| Domain and email                 | Domain expiry (Name.com, Student Pack year ends ~Nov 2027); spoofing                 | HSTS preload (`.app`); Resend domain                        | Calendar reminder + auto-renew; SPF, DKIM, DMARC `p=quarantine` then `reject`                                               | Month 1          |
| Agents and their tools           | Prompt injection from fetched pages; secret exfiltration; destructive commands       | Rules in `AGENTS.md`                                        | See §5                                                                                                                      | Week 1           |

## 2. OWASP and ASVS as the yardstick

**[R]** Use OWASP ASVS 5.0 level 1 as the launch bar and level 2 for authentication, session,
access control and data protection before the community or payments. Map each requirement to a
test or a written decision in `docs/audit/asvs.md`. The Top 10 items most relevant to Path:

| OWASP Top 10 area           | Path today                                      | Next step                                                                                  |
| --------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Broken access control       | RLS + tests                                     | Keep "every table has a test" as a hard CI rule; admin AAL2                                |
| Cryptographic failures      | TLS everywhere, HSTS preload                    | Encrypted backups (`age`)                                                                  |
| Injection                   | PostgREST, parameterised; React escaping        | Safe Markdown renderer for community; no `dangerouslySetInnerHTML` outside the static case |
| Insecure design             | Threat model now written                        | Review this table at each phase gate                                                       |
| Security misconfiguration   | Headers asserted in e2e                         | Add `security.txt`; check Supabase auth settings (redirect allowlist, OTP expiry)          |
| Vulnerable components       | Lockfiles only                                  | Dependabot + osv-scanner + cargo-deny                                                      |
| Identification and auth     | Magic link                                      | CAPTCHA, rate limits, MFA for admins                                                       |
| Software and data integrity | Generated types checked in CI; WASM stamp check | SHA-pinned actions; signed commits optional                                                |
| Logging and monitoring      | No PII in logs                                  | `job_runs`, uptime check, alert on failures                                                |
| SSRF                        | No server-side fetch of user URLs               | Keep it that way (BYOK calls are from the browser)                                         |

## 3. Secrets

- **[F]** Secrets today: Supabase URL and service role (Actions), Adzuna keys (Actions), Resend key
  (Actions and Vercel), Supabase anon key (Vercel).
- **[R]** Rules: one secret per purpose and environment (staging vs production); production
  secrets only in GitHub environments with Pablo's approval for deploy jobs and in Vercel's
  production scope; rotate the service-role key at launch and after any collaborator leaves;
  gitleaks in a pre-commit hook and in CI; a written list of every secret, where it lives and how
  to rotate it (`docs/ops/secrets.md`, names only, never values).
- **[R]** Use Supabase's newer secret API keys or a dedicated Postgres role for the pipeline so
  that a leak of the postings key cannot read `auth.users` **[?]** check what the current
  Supabase key system allows.

## 4. Supply chain

| Layer          | Control                                                                                                                                                     | Cost |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| npm            | `npm ci` from lockfile; Dependabot weekly grouped PRs; osv-scanner in CI; agents may not add packages without Pablo's OK (watch for invented package names) | Free |
| Rust crates    | `cargo-deny` (advisories, licences, sources) in the `rust` job; Dependabot for Cargo                                                                        | Free |
| GitHub Actions | Pin every third-party action to a full commit SHA with a version comment; Dependabot for actions; `permissions: contents: read` by default (already)        | Free |
| Build output   | WASM stamp check (exists); generated TS types check (exists)                                                                                                | Free |
| Code review    | Second-model review of every agent PR (`14`), Pablo approves merges to `main`                                                                               | Free |

CI minutes are now a budget (private repo: about 2,000-3,000 standard minutes a month [S4]); the
scanners above add about 1-2 minutes per run, so they run on pull requests and nightly, not on
every push to a feature branch.

## 5. AI agents without new risks

1. **Least privilege**: agents run in their own git worktree on a branch; they cannot push to
   `main`; they never get production keys; local `.env.local` points at staging.
2. **Deny lists** in the agent configs: reading `.env*`, `~/.ssh`, browser profiles; running
   `git push --force`, `supabase db push` against production, `rm -rf` outside the worktree.
   OpenCode supports per-agent permissions [S20].
3. **Prompt injection**: research agents that read the web produce **files with quotes and URLs**,
   never commands; a different session (or Pablo) decides what to do with them. Instructions
   found inside fetched pages are ignored by rule (written in `AGENTS.md`).
4. **Data boundaries by provider**: no personal data of users, no secrets and no production dumps
   to any model. Code and public content may go to Google, DeepSeek or Z.ai; the trade-off of
   sending private code to providers outside the EU is accepted explicitly in `14`.
5. **Verification is not the agent's word**: CI, tests and the reviewer model decide "done".

## 6. Incident response and breach notification

Write `docs/ops/incident-runbook.md` (one page) with:

1. **Detect**: uptime alert, job failure email, user report to the contact address, provider
   notice.
2. **Contain** (first hour): rotate the affected key, disable the feature with its flag, pause the
   alerts job (`ALERTS_LIVE` off), put the site in read-only mode if the database is at risk.
3. **Assess**: what data, whose, how many, since when. Keep notes with timestamps.
4. **Notify**: if personal data was breached and there is a risk to people, notify the **AEPD
   within 72 hours** of becoming aware (GDPR art. 33) through its electronic office; if the risk
   is high, tell the affected users without undue delay (art. 34). Record every incident in a
   breach register even when not notified.
5. **Recover**: restore from the last good dump (`04` §4), verify with the pgTAP suite.
6. **Learn**: blameless post-mortem in `docs/ops/incidents/YYYY-MM-DD.md`.

Also publish `/.well-known/security.txt` with the contact address and a short responsible
disclosure note.

## 7. Abuse, bots and usage limits

| Surface                     | Control                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| Sign-in (magic link)        | CAPTCHA; per-email and per-IP limits; generic responses (no "this email does not exist")               |
| Saves, applications, alerts | Per-user row limits via check constraints (some exist: sizes, cardinality)                             |
| Submissions and community   | Postgres rate-limit function per user and action; first post reviewed; new accounts limited for 7 days |
| Postings and pages          | Static and cached; Vercel's firewall rules for obvious floods                                          |
| Email sending               | Hard cap per run (exists: 90); per-day budget below the provider limit                                 |

## 8. Resilience and recovery

- **[F]** Single points of failure: Vercel (web), Supabase (data and auth), Resend (sign-in emails),
  GitHub (code and jobs), Name.com (domain).
- **[R]** Keep each replaceable (`10-scaling-and-providers.md`): Next.js can run on other hosts via
  OpenNext [S8]; Postgres dumps restore anywhere; email sending behind one small adapter; the
  repo mirrored weekly to a second private remote (free) so a lost GitHub account is not fatal.
- **[R]** A failed sign-in email is the most visible outage: if Resend is down, Supabase's own
  email sender can be switched back temporarily (low limits) **[?]** check before relying on it.
