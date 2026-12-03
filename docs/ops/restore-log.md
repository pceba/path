# Database Restore Drill Log

Monthly record of `db-restore-drill.yml` verification runs.

Rules:

- Record **counts, sizes, and pass/fail status only** — never row data, user emails, or secrets.
- `db-restore-drill.yml` never commits automatically; append each verified drill manually via PR.

| Date (UTC) | Trigger             | Backup Run ID | Encrypted Size | pgTAP Result | Tables / Row Counts Verified | Operator | Notes                                                                                                                                                   |
| ---------- | ------------------- | ------------- | -------------- | ------------ | ---------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| _Pending_  | `workflow_dispatch` | —             | —              | —            | —                            | Pablo    | Run first manual `db-backup.yml` and `db-restore-drill.yml` after configuring `SUPABASE_DB_URL`, `AGE_RECIPIENT`, and `restore-drill` / `AGE_IDENTITY`. |
