# Handover: Launch Compliance & Founder Execution Vault

Created the 6 launch governance, legal-draft, security-ops, and commercial documents (plus this handover) strictly aligned with `docs/strategy/05`, `06`, `08`, `11`, `20`, and `supabase/migrations/`.

## Files Created

1. [`docs/legal/rat.md`](file:///c:/Users/pablo/path/docs/legal/rat.md) — GDPR Art. 30 Record of Processing Activities covering all current user tables (`auth.users`, `profiles`, `consents`, `saved_items`, `applications`, `alert_subscriptions`), direct contact, security logs, and explicit zero-PII exclusions (`metrics_daily` / `bump_metric`, on-device WASM/Encaje, browser-only BYOK AI).
2. [`docs/legal/dpia-launch.md`](file:///c:/Users/pablo/path/docs/legal/dpia-launch.md) — Concise 2-page DPIA screening & launch risk matrix mapping codebase mitigations (3-layer 16+ gate, RLS + pgTAP CI tests, `delete_my_account` + export/delete test guard, `sessionStorage` + CSP `connect-src`, `metrics_daily`, `age` backups) and setting an explicit full-DPIA trigger before Phase F (community / 18+ peer practice).
3. [`docs/legal/collaborator-agreement-draft.md`](file:///c:/Users/pablo/path/docs/legal/collaborator-agreement-draft.md) — Spanish 1-page volunteer collaboration & IP licence draft (`[borrador para revisión legal]`): non-employment/no-equity clause, non-exclusive worldwide royalty-free licence (including commercial use by Path + CC BY-NC-SA 4.0), attribution & credit-withdrawal right, confidentiality, and zero-scraping/verified-sources rule.
4. [`docs/ops/breach-runbook.md`](file:///c:/Users/pablo/path/docs/ops/breach-runbook.md) — 72-hour AEPD breach triage runbook (0-2h containment & key rotation, 2-24h scope & 16-17 minor risk assessment, <=72h `sedeagpd.gob.es` & user notice) plus an empty GDPR Art. 33(5) Breach Register.
5. [`docs/ops/launch-checklist.md`](file:///c:/Users/pablo/path/docs/ops/launch-checklist.md) — Tickable February 2027 Go/No-Go checklist grouped into Automated Gates, Legal & Identity, Security & Ops, Content, and Distribution.
6. [`docs/commercial/media-kit-draft.md`](file:///c:/Users/pablo/path/docs/commercial/media-kit-draft.md) — Spanish 1-page Employer Pilot Media Kit (Spring 2027 free pilots + Autumn 2027-28 reference rates) and free University Club Pitch Sheet using `[CIFRA REAL DE metrics_daily]` placeholders.

## Placeholders Pablo Must Fill Before Use / Launch

- `[NOMBRE COMPLETO]`, `[NIF]`, `[CORREO DE CONTACTO]`, `[DIRECCIÓN DE CONTACTO]` (aligned with `NEXT_PUBLIC_CONTROLLER_*` / `{{CONTROLLER_*}}` constants).
- `[CIUDAD]`, `[FECHA]`, collaborator identity fields, and `[NOMBRE PÚBLICO O ALIAS]` when issuing contributor agreements.
- `[CIFRA REAL DE metrics_daily]` and `[MES / AÑO]` in `media-kit-draft.md` after launch data accrues.

## Items Marked `[pendiente de revisión legal]` (Lawyer / Clinic Session)

1. **`docs/legal/rat.md`:**
   - Alignment check of Spanish activity names against `privacy.tsx`.
   - US international transfer mechanism (EU-US DPF vs SCCs) per processor (Supabase, Vercel, Resend, GitHub) and Resend EU sending region availability.
   - GitHub (Microsoft) DPA coverage for a personal account running `cw-alerts` (vs migrating to EU).
   - Retention period for `consents` (account life + statutory limitation period).
   - Legal basis for weekly job alerts (Consent Art. 6.1.a + LSSI Art. 21 vs Contract Art. 6.1.b).
   - Final inbox provider transfer status for direct communications.
2. **`docs/legal/dpia-launch.md`:**
   - Whether 16-17 minors + on-device matching triggers a mandatory formal DPIA at v1 launch.
   - Proportionality of birth-year age gate for v1 (and later for Phase F 18+ peer practice).
   - Moving `cw-alerts` off GitHub Actions or confirming GitHub DPA.
   - Retention period for `consents` and Gemini EEA free-tier BYOK terms notice.
   - Confirmation that `metrics_daily` server-side aggregate counters require no LSSI cookie banner.
3. **`docs/legal/collaborator-agreement-draft.md`:**
   - Whole draft marked `[borrador para revisión legal]`; specifically check: non-employment/no-equity wording, licence vs assignment of economic IP rights (and transferability to a future SL), commercial-use compatibility with CC BY-NC-SA 4.0, credit withdrawal scope, and Spanish jurisdiction clause.
4. **`docs/ops/breach-runbook.md`:**
   - Borderline risk vs no-risk / high-risk classification escalation before the 72h AEPD deadline.

## Verification

- Formatted all 7 markdown files with `npx prettier --write` and verified `npx prettier --check` passes cleanly.
