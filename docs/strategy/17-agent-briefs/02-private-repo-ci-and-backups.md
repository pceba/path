---
slug: private-repo-ci-and-backups
model: deepseek-v4-pro
reviewer: agy
needs-decisions: [D3]
deps-approved: false
port: none
owned:
  - .github/workflows/**
  - .github/dependabot.yml
  - .gitleaks.toml
  - deny.toml
  - scripts/ops/**
  - docs/ops/**
  - LICENSE # only if D3 = (b)
read-only:
  - crates/**
  - package.json
  - supabase/**
  - docs/strategy/04-data-architecture.md
  - docs/strategy/06-security-and-resilience.md
  - docs/strategy/10-scaling-and-providers.md
---

# Private repo: CI diet, free scanners, encrypted backups

## Why

A private repo pays for Actions minutes: about 2,000 (Free) or 3,000 (Pro) a month [S4], and last
week used about 2,150 in seven days [S47]. GitHub's free secret scanning is for public repos, and
the database has no backups at all [S6]. See `10` §1, `06` §3-4, `04` §4.

## Do

1. **CI diet** in `.github/workflows/ci.yml` and `lighthouse.yml`:
   - `concurrency: { group: ${{ github.workflow }}-${{ github.ref }}, cancel-in-progress: true }`
     except on `main`.
   - Path filters with a first "changes" job (use `git diff` in a shell step; do not add a
     third-party action): web `check` only when files outside `docs/**`, `*.md`, `notes/**`
     change; `rust` and `wasm` only for `crates/**`, `config/**`, `Cargo.*`, `rust-toolchain.toml`;
     `supabase-rls` only for `supabase/**`, `src/lib/supabase/**`.
   - Playwright runs on pushes to `main` and on pull requests to `main`, not on other branches.
   - Lighthouse: nightly schedule and manual dispatch only.
2. **Pin every third-party action to a full commit SHA** with the version as a comment (look up
   each SHA from the action's releases; do not invent SHAs; if you cannot verify one, list it in
   the handover).
3. **`.github/dependabot.yml`**: npm, cargo and github-actions; weekly; grouped minor and patch
   updates; open PR limit 5.
4. **Security workflow** `security.yml` (pull requests to `main`, nightly, manual): gitleaks
   (official release binary downloaded and checksum-verified in the step, full history on the
   nightly run), osv-scanner on `package-lock.json` and `Cargo.lock`, `cargo deny check` with a
   `deny.toml` (advisories, licences allowing MIT/Apache-2.0/BSD/ISC/MPL-2.0/Unicode, sources).
5. **Backups** `db-backup.yml`: weekly (Sunday 03:00 UTC) and manual. Secrets: `SUPABASE_DB_URL`
   (pooler connection string) and variable `AGE_RECIPIENT` (public key). Steps: `supabase db
dump` for schema and data (check the CLI docs for including the `auth` schema; write what you
   find in the handover), encrypt with `age -r`, upload as an artifact with 30-day retention.
   **The log prints sizes and table counts only, never data.**
6. **Restore drill** `db-restore-drill.yml`: monthly and manual, in a GitHub environment
   `restore-drill` (Pablo adds the `AGE_IDENTITY` secret and himself as required reviewer):
   download the latest artifact, decrypt, `supabase start`, restore, run `supabase test db`,
   print row counts per table. Append the result to `docs/ops/restore-log.md` in the handover
   (the job must not commit).
7. **`scripts/ops/actions-minutes.mjs`**: with `gh run list` and `gh run view --json jobs`, sum
   job minutes (rounded up per job) for the last 30 days by workflow; print a table.
8. **`docs/ops/README.md`**: what each workflow does, which secrets it needs (names only), how to
   run a restore by hand.
9. If D3 = (b): replace `LICENSE` with a short proprietary notice (text in the handover for
   Pablo to approve before merge).

## Do not

- Change what the jobs test (only when they run).
- Add marketplace actions for path filtering or backups.
- Touch `postings.yml` or `alerts.yml` schedules.

## Done when

- A commit touching only `docs/**` runs the `changes` job and skips the rest (under 2 minutes).
- A commit touching `crates/**` runs `rust` and `wasm`; one touching `supabase/**` runs `supabase-rls`.
- The security workflow passes on `main` (or lists real findings in the handover).
- A manual `db-backup` run produces an encrypted artifact; the log shows no row data.
- `actions-minutes.mjs` prints a table; its 30-day estimate for a normal week of work is under 2,500.

## Checks

```powershell
npx prettier --check .
node scripts/agent/check-ownership.mjs docs/strategy/17-agent-briefs/02-private-repo-ci-and-backups.md
node scripts/ops/actions-minutes.mjs
# push the branch only if Pablo says so; otherwise validate YAML with actionlint if available locally, or describe the manual test plan in the handover
```

## Stop and ask if

- Any job is a required status check somewhere (branch protection), or Vercel depends on a job name.
- `supabase db dump` cannot include the `auth` schema without extra privileges.
