# Operations & CI/CD Runbook

Operational documentation for Path's GitHub Actions workflows, security scanners, encrypted database backups, and disaster recovery.

## Workflows

| Workflow                      | File                                                   | Schedule / Trigger                                                                | Purpose                                                                                                                                                                                                                                                                                        |
| ----------------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CI                            | `.github/workflows/ci.yml`                             | `push` to `main`, `pull_request`, nightly (`37 2 * * *` UTC), `workflow_dispatch` | Path-filtered `changes` job gates `check` (web), `supabase-rls` (DB/pgTAP/signed-in a11y), `rust`, and `wasm`, with `ci-gate` aggregating outcomes. `e2e:smoke` runs on PRs; the full 2-shard Playwright `e2e` suite runs on the nightly `schedule` or `workflow_dispatch` (`full_e2e: true`). |
| Lighthouse CI                 | `.github/workflows/lighthouse.yml`                     | Weekly Monday (`23 3 * * 1` UTC) + `workflow_dispatch`                            | Restores `.next/cache`, builds the app, runs `@lhci/cli` mobile preset on 10 key routes, and stores `.lighthouseci` reports for 14 days.                                                                                                                                                       |
| Security                      | `.github/workflows/security.yml`                       | `push` to `main`, PRs to `main`, nightly (`17 4 * * *` UTC), `workflow_dispatch`  | Single consolidated `security` job that checks out full history once and runs `gitleaks` (`.gitleaks.toml`), `osv-scanner` (`package-lock.json`, `Cargo.lock`), and `cargo-deny` (`deny.toml`) sequentially, verifying downloaded binaries against committed SHA256 digests.                   |
| Database Backup               | `.github/workflows/db-backup.yml`                      | Weekly Sunday `03:00` UTC + `workflow_dispatch`                                   | Dumps `public` schema snapshot and `public,auth` data (excluding `auth.schema_migrations` and `auth.instances` via `-x`), encrypts with `age`, logs counts/sizes only, 30-day artifact.                                                                                                        |
| Database Restore Drill        | `.github/workflows/db-restore-drill.yml`               | Monthly 1st `04:00` UTC + `workflow_dispatch`                                     | Starts local Supabase + `supabase db reset --no-seed`, runs `supabase test db` pgTAP first, decrypts backup in `restore-drill`, loads `data.sql`, verifies `on_auth_user_created` & counts.                                                                                                    |
| Weekly Data Round             | `.github/workflows/weekly-data-round.yml`              | Weekly Monday (`15 6 * * 1` UTC) + `workflow_dispatch`                            | Read-only verification of official source URLs; restores and persists `.cache/rounds` as the `weekly-data-round-cache` 30-day artifact (skipped on dry runs) for hash-drift detection and uploads the `weekly-data-round` Markdown report.                                                     |
| Alerts / Postings / Keepalive | `alerts.yml`, `postings.yml`, `supabase-keepalive.yml` | Existing schedules                                                                | Unchanged by this stream; `alerts.yml` and `postings.yml` handle digest emails and opportunity ingestion, `supabase-keepalive.yml` prevents free-tier pausing.                                                                                                                                 |

## Vercel Deployments (Hobby Quota Guardrails)

To stay within Vercel Hobby's free-tier daily deployment quota (`AGENTS.md` Hard Rule 2), `vercel.json` at the repository root restricts both **which branches** create deployments and **which commits** on `main` run a Next.js build:

- **Branch rule (`git.deploymentEnabled`)**: Automatic deployments are enabled **only for `main`** (`"**": false`, `"main": true`). Vercel evaluates `git.deploymentEnabled` keys with minimatch syntax where `*` does not match `/` but `**` matches across `/`, and a matching `true` rule takes precedence over `false`. Blocking non-`main` branches here is critical because builds canceled later by `ignoreCommand` still count against Vercel Hobby's 100 deployments/day quota. Pushes to slash-delimited feature branches and `dependabot/*` branches do not create automatic Vercel preview deployments (existing branches created before this change must rebase onto `main` to pick up `vercel.json`); pull requests are validated by GitHub Actions `ci-gate` (`.github/workflows/ci.yml`).
- **Path filter & branch guard (`ignoreCommand`)**: Vercel runs `node scripts/ops/vercel-ignore.mjs` before installing dependencies:
  - **Defense-in-depth branch/environment guard (exit `0`)**: Before inspecting git history or `VERCEL_GIT_PREVIOUS_SHA`, the script skips the build whenever `VERCEL_ENV` is set and is not `"production"`, or `VERCEL_GIT_COMMIT_REF` is set and is not `"main"`.
  - **Skips build (exit `0`)** on `main` when every changed file since `VERCEL_GIT_PREVIOUS_SHA` (or `HEAD^` locally) is non-web:
    - Docs & repo metadata (aligned with `.github/workflows/ci.yml`): `docs/*`, `notes/*`, `README.md`, `PROGRESS.md`, `AGENTS.md`, `LICENSE`
    - Workflow-only files: `.github/*`
    - Rust-only files (when committed WASM/generated artifacts did not change): `crates/*`, `.cargo/*`, `Cargo.toml`, `Cargo.lock`, `deny.toml`, `rust-toolchain.toml`
  - **Runs build (exit `1`)** on `main` when any web-impacting path changes (including `src/*`, `src/lib/wasm/*`, `src/lib/generated/*`, `config/*`, `content/*`, `public/*`, `package.json`, `package-lock.json`, `next.config.mjs`, `vercel.json`, or `scripts/*`).
  - **Fails open (exit `1`)** on `main` whenever the base commit cannot be resolved (initial deployments, shallow clones, or missing/all-zeros `VERCEL_GIT_PREVIOUS_SHA`).
- **Manual preview workflow**: When a maintainer explicitly needs a live preview URL for a non-`main` branch (for example, to test a visual change on a mobile device), trigger an ad-hoc preview deployment manually via the Vercel CLI (`npx vercel` from the branch) or from the Vercel dashboard (_Deployments → Create Deployment_ for that branch/commit).
- **Run unit tests locally**:

  ```bash
  node --test scripts/ops/vercel-ignore.test.mjs
  ```

## Secrets and Variables (Names Only)

Never commit secret values or personal credentials. Configure these in GitHub Settings → Secrets and variables → Actions:

| Name              | Scope                       | Kind     | Used by                | Notes                                                                                                                                      |
| ----------------- | --------------------------- | -------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `SUPABASE_DB_URL` | Repository                  | Secret   | `db-backup.yml`        | Must use the Supavisor **Session Mode** pooler URL (port `5432`), not Transaction Mode (`6543`), because `pg_dump` requires session state. |
| `AGE_RECIPIENT`   | Repository                  | Variable | `db-backup.yml`        | `age` public key (`age1...`) generated by `age-keygen`. Safe to store as a repository variable.                                            |
| `AGE_IDENTITY`    | Environment `restore-drill` | Secret   | `db-restore-drill.yml` | `age` private key (`AGE-SECRET-KEY-1...`). Guard `restore-drill` environment with Pablo as required reviewer.                              |

### Initial `age` Key Setup

1. Install `age` locally and generate a dedicated backup keypair:

   ```bash
   age-keygen -o path-backup-identity.txt
   ```

2. Store the entire file contents (the `AGE-SECRET-KEY-1...` line) in your password manager and as the `AGE_IDENTITY` secret inside the GitHub `restore-drill` environment.
3. Copy the printed `# public key: age1...` value into the GitHub repository variable `AGE_RECIPIENT`.
4. Delete `path-backup-identity.txt` from your local disk once saved in your password manager.

## Running Backups and Restore Drills

Trigger a manual backup:

```bash
gh workflow run db-backup.yml
```

Trigger a monthly/manual restore drill (requires approving the `restore-drill` environment deployment):

```bash
gh workflow run db-restore-drill.yml
```

After each restore drill succeeds, append a summary row (counts and pgTAP status only — never row data) to [`docs/ops/restore-log.md`](./restore-log.md).

## Manual Disaster Recovery (RPO 7 days, RTO 4 hours)

Use this procedure if the production Supabase project is lost or corrupted.

> **Important:** Repo migrations (`supabase/migrations/`) are the authoritative source for database schema — including triggers attached to Supabase-managed schemas such as `on_auth_user_created` on `auth.users` (which enforces the 16+ age gate). The `schema.sql` inside each backup archive is kept as a point-in-time DDL snapshot for auditing/forensics only. **Never** run `DROP SCHEMA public CASCADE` on a Supabase database (it silently drops `auth.users` triggers like `on_auth_user_created`), and **never** grant `ALL ON SCHEMA public` to `anon` or `authenticated`.

1. **Provision target database**: Create a new Supabase EU project and copy its **Session Mode** pooler connection string (port `5432`).
2. **Fetch encrypted backup**: Download the latest `db-backup` artifact from GitHub Actions (`gh run download <run-id> --name db-backup`) or retrieve the monthly offline copy from Pablo's personal drive.
3. **Decrypt into a temporary directory**:

   ```bash
   age --decrypt -i /path/to/age-identity.txt -o backup.tar.gz db-backup.tar.gz.age
   tar -xzf backup.tar.gz
   ```

4. **Apply repo migrations and load `data.sql`**:

   Push all migrations from `supabase/migrations/` first so every table, RLS policy, and `auth.users` trigger (`on_auth_user_created`) is created cleanly. Then truncate `public` tables (leaving `auth.instances` and `auth.schema_migrations` untouched) and load `data.sql` in a single transaction with `SET session_replication_role = replica;`:

   ```bash
   export TARGET_DB_URL="postgresql://postgres.<ref>:<password>@<pooler-host>:5432/postgres"
   supabase db push --db-url "$TARGET_DB_URL"
   {
     printf 'SET session_replication_role = replica;\n'
     cat <<'SQL'
   DO $$
   DECLARE
     tbls text;
   BEGIN
     SELECT string_agg(format('%I.%I', schemaname, tablename), ', ')
     INTO tbls
     FROM pg_tables
     WHERE schemaname = 'public';
     IF tbls IS NOT NULL THEN
       EXECUTE 'TRUNCATE TABLE ' || tbls || ' RESTART IDENTITY';
     END IF;
   END $$;
   SQL
     cat data.sql
   } | psql "$TARGET_DB_URL" -v ON_ERROR_STOP=1 --single-transaction -f -
   ```

5. **Verify `auth.users` trigger and row counts (counts only, never row data)**:

   Confirm `on_auth_user_created` is still present and enabled (`tgenabled` is `O` or `A`) on `auth.users`, then run `ANALYZE` and inspect table row counts:

   ```bash
   psql "$TARGET_DB_URL" -v ON_ERROR_STOP=1 -c "SELECT t.tgname, t.tgenabled FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'auth' AND c.relname = 'users' AND t.tgname = 'on_auth_user_created' AND NOT t.tgisinternal;"
   psql "$TARGET_DB_URL" -v ON_ERROR_STOP=1 -c "ANALYZE; SELECT schemaname, relname, n_live_tup AS row_count FROM pg_stat_user_tables WHERE schemaname IN ('public', 'auth') ORDER BY 1, 2;"
   ```

6. **Re-apply non-database configuration**: Database dumps do not include Supabase dashboard Auth provider settings, SMTP/Resend credentials, redirect URL allowlists, Edge Function secrets, or Vercel environment variables. Re-configure those manually in Supabase and Vercel.
7. **Verify and clean up**: Test magic-link sign-in and remove all decrypted `schema.sql`, `data.sql`, `backup.tar.gz`, and temporary key files.

## Security Scanner Pinning

Downloaded CI and security binaries are pinned to both an exact GitHub release tag and a committed 64-character lowercase hex SHA256 digest directly in workflow `env:` blocks, with no `releases/latest` fallback:

- `.github/workflows/ci.yml`: `ACTIONLINT_VERSION` + `ACTIONLINT_SHA256` (`rhysd/actionlint`)
- `.github/workflows/security.yml`: `GITLEAKS_VERSION` + `GITLEAKS_SHA256` (`gitleaks/gitleaks`) and `OSV_SCANNER_VERSION` + `OSV_SCANNER_SHA256` (`google/osv-scanner`)

Each download step fails immediately via bash `:?` parameter expansion if its `*_VERSION` or `*_SHA256` variable is unset or empty, downloads only the binary archive or executable (not a remote checksum file from the same mutable tag), and verifies it with `echo "${<TOOL>_SHA256:?...}  ${ASSET}" | sha256sum -c -`. `node scripts/ops/pin-actions.mjs --check` enforces that every `*_SHA256` env entry is 64 lowercase hex characters and rejects `releases/latest` in `.github/workflows/*.yml`.

### Bumping a pinned binary version and SHA256 digest

1. Inspect the target release to confirm the tag and expected Linux x64/amd64 asset name:

   ```bash
   gh release view <tag> --repo <owner/repo>
   ```

2. Download the asset into a temporary directory and compute its SHA256 digest locally (optionally cross-checking against the release's checksums file):

   ```bash
   gh release download <tag> --repo <owner/repo> --pattern "<asset>" --dir /tmp/verify-bin
   sha256sum /tmp/verify-bin/<asset>
   ```

3. Update both `*_VERSION` and `*_SHA256` in `.github/workflows/ci.yml` or `.github/workflows/security.yml` with the new tag and 64-character lowercase hex digest.
4. Validate the workflow changes before committing:

   ```bash
   node scripts/ops/pin-actions.mjs --check
   actionlint .github/workflows/*.yml
   ```

## Operations Scripts

- **Actions minutes audit** (last 30 days, rounded up per job):

  ```bash
  node scripts/ops/actions-minutes.mjs
  ```

- **Check or pin third-party GitHub Actions to full 40-char commit SHAs (and validate `*_SHA256` digests / forbid `releases/latest` in `--check` mode)**:

  ```bash
  node scripts/ops/pin-actions.mjs --check
  node scripts/ops/pin-actions.mjs --dry-run
  node scripts/ops/pin-actions.mjs
  ```

- **Preview or apply the codified `main` branch ruleset** (`.github/rulesets/main.json`; enforces `ci-gate` and `security` required status checks, pull requests before merge, and blocks force pushes and branch deletion; `--apply` requires repository admin permissions via `gh`):

  ```bash
  node scripts/ops/apply-ruleset.mjs --dry-run
  node scripts/ops/apply-ruleset.mjs --apply
  ```

- **Run ops unit tests**:

  ```bash
  npm run test:scripts
  ```

## Inactive account cleanup (24-month GDPR retention)

`.github/workflows/inactive-accounts.yml` enforces the 24-month inactivity retention commitment in `content/legal/privacy.tsx`. It runs monthly on the 1st at `07:00` UTC (`0 7 1 * *`) and supports manual `workflow_dispatch` runs with an optional `apply` boolean input (default `false`).

- **Two-stage flow**: accounts inactive for 23+ months (`inactive_accounts_to_notify`) receive a 30-day advance Spanish email notice via Resend and are stamped via `mark_inactive_notice_sent`. Accounts inactive for 24+ months whose notice was sent at least 30 days ago and that have not signed in since (`inactive_accounts_to_delete`) are deleted via the Supabase Admin API (`DELETE /auth/v1/admin/users/<id>`), cascading across all user tables.
- **Dry-run by default**: `scripts/ops/inactive-accounts.mjs` never sends emails or deletes accounts unless **both** `--apply` is passed **and** the repository variable `INACTIVE_CLEANUP_LIVE` is `"true"`. Logs output aggregate counts only (never emails or user IDs). If `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` is unset, the workflow skips with exit `0`.
- **Required secrets and variable** (GitHub Settings -> Secrets and variables -> Actions):
  - `SUPABASE_URL` (Repository secret)
  - `SUPABASE_SERVICE_ROLE_KEY` (Repository secret)
  - `RESEND_API_KEY` (Repository secret, required for live mode)
  - `RESEND_FROM` (Repository secret, verified Resend sender, required for live mode)
  - `INACTIVE_CLEANUP_LIVE` (Repository variable, set to `"true"` only when ready to activate live notices and deletions)
- **Run unit tests locally**:

  ```bash
  node --test scripts/ops/inactive-accounts.test.mjs
  ```
