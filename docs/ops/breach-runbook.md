# Personal Data Breach Response Runbook (72-Hour AEPD Protocol)

**Owner:** `[NOMBRE COMPLETO]` (`[CORREO DE CONTACTO]`)
**Legal benchmark:** GDPR Arts. 33 & 34; AEPD electronic notification portal (`sedeagpd.gob.es`).
**Core rule:** Record **every** security/personal-data incident in the Breach Register (§2) under GDPR Art. 33(5), even if assessment concludes no AEPD notification is required.

## 1. Hour-by-Hour Triage Checklist

### Phase 1: 0 to 2 Hours — Detect, Contain & Preserve

- [ ] **Start UTC timeline:** Create `docs/ops/incidents/YYYY-MM-DD.md` (private repo only; never store user PII in git). Record exact UTC timestamp of awareness (this starts the 72-hour clock).
- [ ] **Stop active email/job pipelines:** Disable `ALERTS_LIVE` (`false`) and pause the `cw-alerts` GitHub Actions workflow immediately.
- [ ] **Rotate affected credentials immediately:**
  - Supabase: rotate `SUPABASE_SERVICE_ROLE_KEY` (and database password / anon key if compromised).
  - Resend: revoke and regenerate API key.
  - GitHub: revoke compromised PATs / rotate Actions environment secrets.
  - Adzuna / external feeds: rotate API keys if affected.
- [ ] **Isolate web surface:** Disable affected feature flag, revoke active Supabase user sessions if auth tokens leaked, or switch app to maintenance / read-only mode if database integrity is at risk.
- [ ] **Preserve evidence:** Export/snapshot Vercel logs, Supabase Auth/DB logs, and GitHub Actions run metadata before retention expires. Do not paste PII into commits or AI prompts.

### Phase 2: 2 to 24 Hours — Assess Scope & Risk (16-17 Minors Priority)

- [ ] **Identify affected tables & data:** Check which tables are involved (`auth.users`, `profiles`, `consents`, `saved_items`, `applications`, `alert_subscriptions`, contact inbox). Remember `metrics_daily` holds zero PII and BYOK keys stay in browser `sessionStorage` unless XSS occurred.
- [ ] **Quantify affected data subjects:** Approximate record count, exposure window (start UTC to containment UTC), and **specifically verify whether accounts of 16-17 year old minors** (birth year in `profiles`) are affected.
- [ ] **Classify breach type:** Confidentiality (unauthorized read/exfiltration), Integrity (unauthorized modification), or Availability (loss/encryption without backup).
- [ ] **Verify data integrity & recover:** Compare against latest `age`-encrypted backup (`db-backup`). If restoring, verify RLS policies with pgTAP (`supabase-rls` CI suite) before re-enabling traffic.
- [ ] **Assess GDPR risk level:**
  - _No risk_ (unlikely if plaintext emails or notes were exposed): document rationale in register; no AEPD notice needed.
  - _Risk to rights and freedoms_: **AEPD notification mandatory <= 72h**.
  - _High risk_ (e.g., exposed sensitive notes, minors' emails/profiles combined with phishing risk, or unencrypted account compromise): **AEPD notification <= 72h + direct user notice without undue delay**.
  - If risk classification is borderline, consult a privacy lawyer before the 72h deadline `[pendiente de revisión legal]`.

### Phase 3: <= 72 Hours — Regulatory & User Notification

- [ ] **Submit AEPD notification (GDPR Art. 33):** File via `sedeagpd.gob.es` within 72 hours of becoming aware. Include:
  1. Nature of breach, categories and approximate count of data subjects and records.
  2. Contact details: `[NOMBRE COMPLETO]`, `[CORREO DE CONTACTO]`.
  3. Likely consequences (noting 16-17 year olds if applicable).
  4. Measures taken or proposed to contain and mitigate.
     _(If full investigation is incomplete at hour 60, submit an initial notification before hour 72 and file phased updates.)_
- [ ] **Notify affected users if High Risk (GDPR Art. 34):** Send clear, direct Spanish notice (understandable by a 16-year-old per GDPR Art. 12) stating what happened, potential impact, protective steps they should take (e.g., phishing vigilance), and `[CORREO DE CONTACTO]`.
- [ ] **Close & learn:** Update the Breach Register below, complete the blameless post-mortem in `docs/ops/incidents/YYYY-MM-DD.md`, and add automated regression checks/tests before reopening affected flows.

---

## 2. Personal Data Breach Register (GDPR Art. 33(5))

_Keep in the private repository only. Never store real affected user emails or raw PII inside this table._

| Incident ID                                        | Detected At (UTC) | Summary & Root Cause | Data Categories & Affected Count (16-17 Minors?) | Risk Level | AEPD Notified? (<=72h / Portal Ref) | Users Notified? (Art. 34) | Containment & Remediation | Post-Mortem File |
| -------------------------------------------------- | ----------------- | -------------------- | ------------------------------------------------ | ---------- | ----------------------------------- | ------------------------- | ------------------------- | ---------------- |
| _(Empty — add row INC-YYYY-001 on first incident)_ |                   |                      |                                                  |            |                                     |                           |                           |                  |
