# Handover: Private Repo CI Diet, Free Scanners & Encrypted Backups

Implements Brief 02 (`docs/strategy/17-agent-briefs/02-private-repo-ci-and-backups.md`).

## 1. Files Changed / Created

- `.github/workflows/ci.yml`: added `concurrency` (cancels in-progress runs except on `main`), pure `git diff` `changes` job (`web`, `rust`, `supabase` outputs), gated `check`, `supabase-rls`, `rust`, and `wasm`, and gated Playwright smoke (`npm run e2e`) to `main` pushes and `pull_request` events only.
- `.github/workflows/lighthouse.yml`: restricted triggers to nightly `cron: "23 3 * * *"` and `workflow_dispatch`, with `concurrency`.
- `.github/workflows/security.yml`: added `gitleaks` (official release tarball + checksum verification), `osv-scanner` (official release binary + `osv-scanner_SHA256SUMS` verification on `package-lock.json` and `Cargo.lock`), and `cargo-deny` (`cargo deny check`).
- `.github/workflows/db-backup.yml`: weekly Sunday `03:00` UTC + `workflow_dispatch` encrypted `age` backup (`supabase db dump`), logging sizes and table counts only, 30-day artifact retention.
- `.github/workflows/db-restore-drill.yml`: monthly 1st `04:00` UTC + `workflow_dispatch` drill in `restore-drill` environment (`AGE_IDENTITY` secret), restores latest `db-backup` artifact into `supabase start`, runs `supabase test db`, logs row counts only.
- `.github/dependabot.yml`: weekly grouped minor/patch updates for `npm`, `cargo`, and `github-actions` (`open-pull-requests-limit: 5`).
- `.gitleaks.toml`: extends default rules; allowlists `package-lock.json`, `Cargo.lock`, and `src/lib/wasm/`.
- `deny.toml`: `version = 2` advisories and licenses allowlist (`MIT`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, `MPL-2.0`, `Unicode-3.0`, `Unicode-DFS-2016`, `Zlib`, `CC0-1.0`, `OpenSSL`, `CDLA-Permissive-2.0`) plus crates.io-only sources.
- `scripts/ops/actions-minutes.mjs`: `billableJobMinutes`, `summarizeRunMinutes`, `formatSummaryTable`, and `gh`-backed 30-day minutes summary CLI.
- `scripts/ops/pin-actions.mjs`: scans `.github/workflows/*.yml` and pins third-party actions to 40-char commit SHAs via `gh api` (`--check`, `--dry-run`, and write mode).
- `scripts/ops/ops.test.mjs`: `node:test` unit tests for `actions-minutes.mjs` and `pin-actions.mjs`.
- `docs/ops/README.md` & `docs/ops/restore-log.md`: workflow inventory, secret names, disaster-recovery runbook, and monthly restore log template.

Untouched as instructed: `.github/workflows/alerts.yml`, `.github/workflows/postings.yml`, `.github/workflows/supabase-keepalive.yml`, and `LICENSE`.

## 2. Unpinned Third-Party Actions (Action Required Online)

Because this offline sandbox has no GitHub API access, no commit SHAs were invented. Run `node scripts/ops/pin-actions.mjs` with an authenticated `gh` CLI (or review `--dry-run` first) to pin all 30 occurrences across `.github/workflows/*.yml`:

- `.github/workflows/alerts.yml`: `actions/checkout@v4` (L67), `dtolnay/rust-toolchain@stable` (L69), `Swatinem/rust-cache@v2` (L71)
- `.github/workflows/ci.yml`: `actions/checkout@v4` (L24, L81, L110, L152, L177), `actions/setup-node@v4` (L82, L111), `dtolnay/rust-toolchain@stable` (L153, L178), `Swatinem/rust-cache@v2` (L156, L181), `taiki-e/install-action@v2` (L182)
- `.github/workflows/db-backup.yml`: `supabase/setup-cli@v1` (L20), `actions/upload-artifact@v4` (L85)
- `.github/workflows/db-restore-drill.yml`: `actions/checkout@v4` (L22), `supabase/setup-cli@v1` (L24)
- `.github/workflows/lighthouse.yml`: `actions/checkout@v4` (L26), `actions/setup-node@v4` (L27), `actions/upload-artifact@v4` (L37)
- `.github/workflows/postings.yml`: `actions/checkout@v4` (L29), `dtolnay/rust-toolchain@stable` (L30), `Swatinem/rust-cache@v2` (L31), `actions/upload-artifact@v4` (L49)
- `.github/workflows/security.yml`: `actions/checkout@v4` (L22, L57, L80), `taiki-e/install-action@v2` (L81)

## 3. `supabase db dump` & `auth` Schema Notes

- **Pooler mode**: `SUPABASE_DB_URL` must use the Supavisor **Session Mode** pooler connection string (port `5432`), never Transaction Mode (`6543`), because `pg_dump` relies on session-level state.
- **Schema vs. data split**: Supabase manages the `auth` schema DDL with the internal `supabase_auth_admin` role, so dumping `auth` DDL causes ownership/grant errors on restore. Accordingly, `db-backup.yml` dumps `--schema public` into `schema.sql` and `--data-only --use-copy --schema "public,auth" --exclude-table "auth.schema_migrations"` into `data.sql`.
- **Privilege check on first run**: Verify on the first manual `db-backup.yml` run that the `postgres` pooler role in `SUPABASE_DB_URL` can read `auth.*` tables (`auth.users`, etc.). If Supabase restricts a table under `auth` on your project, either adjust `--exclude-table` or inspect the failing relation in the workflow error log.
- **Outside Postgres**: Auth provider settings, SMTP/Resend settings, redirect URL allowlists, and API secrets are not in SQL dumps and must be re-configured manually during disaster recovery (documented in `docs/ops/README.md`).

## 4. Draft Proprietary `LICENSE` Notice (Decision D3 = (b))

`LICENSE` remains MIT while the repo is public. When flipping the repository private, replace `LICENSE` with the following draft text after your approval:

```text
Copyright (c) 2026 Pablo <surname / Path>. All rights reserved.

This repository and its source code, workflows, and operational configurations
are proprietary and confidential. No part of this repository may be copied,
modified, distributed, or used without the prior written permission of the
copyright holder.

Note: Public guide content published under CC BY-SA retains its stated
content licence where explicitly marked in `content/`.
```

## 5. Checks Run & Next Manual Steps

Local checks passed after final edits:

- `node --test scripts/ops/ops.test.mjs` — 6/6 tests passed.
- `node scripts/ops/pin-actions.mjs --check` — verified detection of all 30 unpinned references.
- `npx prettier --check` — run on all modified/created Markdown, YAML, and JS files (report exact result below).

Manual checklist for Pablo before/when switching private:

1. Check GitHub branch protection & Vercel settings to confirm no required status check breaks when `changes` skips `check` on `docs/**`-only PRs (note: GitHub treats skipped `if:` jobs as neutral/passing, unless a third-party app waits forever on a specific job name).
2. Run `node scripts/ops/pin-actions.mjs` online with `gh auth login`, then run `node scripts/ops/pin-actions.mjs --check`.
3. Run `node scripts/ops/actions-minutes.mjs` online to record the baseline 30-day minutes table.
4. Generate an `age` keypair (`age-keygen`), configure `SUPABASE_DB_URL` (secret), `AGE_RECIPIENT` (repo var), and `restore-drill` environment (`AGE_IDENTITY` secret + required reviewer).
5. Trigger `security.yml`, `db-backup.yml`, and `db-restore-drill.yml` manually; verify `cargo deny check` passes on `Cargo.lock` (add any missing permissive crate license if flagged), verify `db-backup.yml` logs show sizes/counts only, and append the first verified drill row to `docs/ops/restore-log.md`.
