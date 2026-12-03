# February 2027 Launch Go/No-Go Checklist

**Rule:** `NEXT_PUBLIC_INDEXABLE=true` is flipped **last**, only after every mandatory item in sections 1 through 4 is checked off and green.

## 1. Automated Gates

- [ ] `npm run verify` passes cleanly on `main` (lint, typecheck, unit tests, WASM stamp check, generated TS types check)
- [ ] `LAUNCH_CHECK=1 node scripts/ops/launch-check.mjs --strict` exits `0`
- [ ] `node scripts/content/check-claims.mjs --strict-count` exits `0`
- [ ] CI `supabase-rls` (pgTAP RLS suite + no-unprotected-table guardrail + GDPR export/delete guard) passes
- [ ] Playwright e2e security & privacy specs pass (security headers, zero CV upload in WASM flow)

## 2. Legal & Identity

- [ ] Fill `NEXT_PUBLIC_CONTROLLER_*` (`{{CONTROLLER_NAME}}`, `{{CONTROLLER_ID}}`, `{{CONTROLLER_ADDRESS}}`, `{{CONTACT_EMAIL}}`) in Aviso legal and Privacy policy; verify economic-aim wording if seeking sponsors
- [ ] Complete 1-session lawyer / legal-clinic review (`docs/strategy/05` §12, `08` §8) and resolve every `[pendiente de revisión legal]` item
- [ ] Sign off `docs/legal/rat.md` (add GitHub Actions to privacy policy processor list & name transfer mechanisms) and `docs/legal/dpia-launch.md`
- [ ] Verify AI Act Art. 50 persistent disclosure labels on `Práctica con IA` and `Revisar CV` + apply lawyer decision on Gemini EEA free-tier notice
- [ ] Replace or resolve the 38-firm logo wall on the home page (switch to plain firm names or archive written trademark permissions)
- [ ] Publish accessibility statement page and DSA Art. 11/12 contact email on `/legal/aviso-legal`
- [ ] Collect signed `collaborator-agreement-draft.md` (finalised) from every collaborator/friend before launch

## 3. Security & Ops

- [ ] Run `pin-actions.mjs` so all third-party GitHub Actions are pinned to full commit SHAs with version comments
- [ ] Run `db-backup` (`age`-encrypted) and verify `db-restore-drill` passes end-to-end
- [ ] Set `ALERTS_LIVE=true` and verify `cw-alerts` dry run, counts-only logs, and 90-email cap per run
- [ ] Switch repository to **private**, update `LICENSE`, remove `/contribuir` dependency on public GitHub issues, and update footer copy (remove "código abierto")
- [ ] Enable private-repo scanners (`gitleaks` pre-commit + CI, `osv-scanner`, `cargo-deny`, Dependabot) and separate per-workflow secrets; rotate `SUPABASE_SERVICE_ROLE_KEY` at launch
- [ ] Add Cloudflare Turnstile CAPTCHA on `/entrar` and per-IP rate limits in Vercel firewall; verify SPF, DKIM, DMARC (`p=quarantine`/`reject`), and publish `/.well-known/security.txt`
- [ ] Confirm `docs/ops/breach-runbook.md` and empty Breach Register are in place and tested against a tabletop scenario

## 4. Content

- [ ] Consultoría 10/10 chapters reviewed by **3 named professionals** (with signed reviewer agreements on file)
- [ ] Replace `reviewer: "founder"` in all launch guides with verified named reviewers and valid `reviewed_at` / `next_review` dates
- [ ] Confirm every factual claim in `content/` cites tier 1-2 sources in front matter (zero unverified figures or dates)

## 5. Distribution

- [ ] Verify production domain in Google Search Console
- [ ] Flip `NEXT_PUBLIC_INDEXABLE=true` in Vercel production environment (remove `noindex`)
- [ ] Confirm 3+ university student clubs aligned for February launch distribution and club resource pack delivery
