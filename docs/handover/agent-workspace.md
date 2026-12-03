---
brief: agent-workspace
branch: agent/agent-workspace
model: agy
attempts: 1
checks_first_try: yes
files_outside_ownership: 0
review_findings: { high: 0, medium: 0, low: 0 }
pablo_fixes:
---

# Handover: Agent workspace

**Questions for Pablo:** Verify with `opencode --help` / `opencode config`: `provider.deepseek.options.apiKey` (`{env:DEEPSEEK_API_KEY}`), `deepseek/deepseek-v4-pro`, `permission.read` globs (`docs/legal/**`, `*.env*`), `permission.bash` (`git push*`), and `reviewer.permission.edit: "deny"` covering `write`. Also test `scripts/agent/new-task.ps1 -Slug demo` locally (`git` absent in sandbox).

**What changed:**

- `opencode.json`: DeepSeek env-var provider, global `read`/`bash` denies, `worker` + read-only `reviewer` agents.
- `scripts/agent/`: `new-task.ps1` (PS 5.1), `check-ownership.mjs`, `check-deps.mjs`, `guards.test.mjs`.
- `docs/INDEX.md`, `docs/briefs/_template.md`, `docs/handover/_template.md`, and two Workflow lines in `AGENTS.md`.

**Checks:** `node --test scripts/agent/*.test.mjs` 10/10 pass (`node --test scripts/agent/` fails on Node 24 Windows); `prettier --check` on owned files + PS1 AST parse pass.
