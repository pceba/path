# Handover: Consulting Claims Ledger (Brief 05)

## Summary

Built the offline research, fetching, validation, and testing scaffold for `content/industrias/consultoria/claims.yaml` with zero fabricated quotes, dates, or salary figures.

## Files created / modified

- `docs/research/consultoria/questions.md` — 100 Spain-first student questions (10 per chapter across all 10 chapters), tagged `<!-- borrador: validar con Pablo -->`.
- `docs/research/consultoria/leads.md` — 44 verified candidate sources (`L01`-`L22` from `content/industrias/consultoria/meta.ts`, `L23`-`L44` covering AEC, BOE XIX Convenio, Hays, Michael Page, Robert Walters, MBB, Tier 2, and Big Four). Marks `mckinsey.com`, `pwc.es`, and BOE PDF as `manual`.
- `docs/research/consultoria/coverage.md` — Chapter-by-chapter readiness matrix mapping the 100 questions to leads, flagging all `meta.ts` `todoVerify` gaps and expected `kind: experience` / «La firma no lo publica» topics.
- `scripts/content/fetch-page.mjs` — Zero-dependency Node ESM fetcher enforcing max 60 pages, login URL refusal, `robots.txt` check (`User-agent: *`), 5-second delay between requests, and visible text extraction into `.cache/claims/<sha256>.txt`.
- `scripts/content/check-claims.mjs` — Zero-dependency Node ESM validator checking required fields, `kind: fact` tier 1-2 rule, `<= 25` word quotes, `meta.ts` `sources` index bounds, valid ISO `checked_at` dates, banned patterns (firm + salary figure, «universidades target»), and accent-sensitive verbatim quote matching against `.cache/claims/`.
- `scripts/content/claims.test.mjs` — `node:test` suite covering pass/fail validation paths, accent/ñ sensitivity, word limits, dates, banned patterns, `meta.ts` source counting, `robots.txt`, and HTML stripping.
- `content/industrias/consultoria/claims.yaml` — Documented empty ledger (`claims: []`) ready for online extraction.
- `.gitignore` — Added `.cache/claims/`.

## Verification

- `node --test scripts/content/claims.test.mjs`
- `node scripts/content/check-claims.mjs content/industrias/consultoria/claims.yaml`
- `npx prettier --check` on all new/edited owned files (excluding `.gitignore`)

## Next steps for Pablo

1. Review and validate `docs/research/consultoria/questions.md`.
2. Run `node scripts/content/fetch-page.mjs --from-leads docs/research/consultoria/leads.md` in an online shell.
3. Manually save visible text for `manual` leads (`mckinsey.com`, `pwc.es`, `BOE-A-2025-7766.pdf`) into `.cache/claims/<sha256>.txt`.
4. Extract 60+ verbatim quotes into `content/industrias/consultoria/claims.yaml` (appending any newly cited sources `#23+` to `content/industrias/consultoria/meta.ts`), then run `node scripts/content/check-claims.mjs content/industrias/consultoria/claims.yaml --strict-count`.
