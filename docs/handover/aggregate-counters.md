---
brief: aggregate-counters
branch: agent/aggregate-counters
model: gemini-2.5-pro
attempts: 2
checks_first_try: no
files_outside_ownership: 0
review_findings: { high: 0, medium: 0, low: 0 }
pablo_fixes:
---

# Handover: Aggregate page counters and campaign short links (D10 + E15)

**Questions for Pablo (if any, first):**

- None.

**What changed:**

- `supabase/migrations/20261203120000_metrics_daily.sql`: added `public.metrics_daily (day, key, count)` with RLS enabled, all table privileges revoked from `public`, `anon`, and `authenticated`, and `security definer` RPC `public.bump_metric(p_key text)` (`set search_path = public, pg_temp`) accepting only `^(page|tool|campaign):[a-z0-9/_-]{1,80}$` (raising `22023` otherwise).
- `supabase/tests/database/metrics.test.sql`: pgTAP tests proving RLS is enabled, `anon` and `authenticated` fail with `42501` on direct table reads/writes, invalid keys raise `22023`, and repeated calls increment daily counts cleanly.
- `src/lib/metrics/keys.ts`, `src/lib/metrics/keys.test.ts`, `src/lib/metrics/campaigns.ts`, `src/lib/metrics/bump.ts`: allowlisted route-group key mapper (`metricKeyForPath`), curated campaign short-link map (`CAMPAIGNS` / `campaignTarget`), and zero-PII `bumpMetric` POST helper (`AbortSignal.timeout(1500)`, silently swallows errors, no-op when env vars are missing).
- `src/proxy.ts`: widened matcher to public routes (excluding `api`, `_next/static`, `_next/image`, `favicon.ico`, `sitemap.xml`, `robots.txt`, and static extensions). `/cuenta/*` continues through `updateSession(request)` unchanged; public `GET` requests (excluding prefetch headers) schedule `bumpMetric(key)` via `NextFetchEvent.waitUntil` and return `NextResponse.next()` with no added cookies.
- `src/app/(public)/c/[slug]/route.ts`: E15 short-link route handler returning `307` (`Cache-Control: no-store`) to internal destinations after recording `campaign:<slug>`, or `404` for unknown slugs.
- `e2e/mock-postgrest.mjs` and `e2e/metrics.spec.ts`: added `POST /rest/v1/rpc/bump_metric`, `GET /__metrics`, and `DELETE /__metrics` to the mock PostgREST server and E2E specs for guide pages, tools, `/c/consultoria`, `/c/no-existe`, `/entrar`, `/robots.txt`, and `/cuenta`.

**NextFetchEvent.waitUntil and static caching:**

- Per `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`, `proxy(request: NextRequest, event: NextFetchEvent)` executes at the network boundary before route/cache resolution, and `event.waitUntil(promise)` keeps the Proxy invocation alive until the background `fetch` settles without delaying the response or marking static routes dynamic.
- In `src/proxy.ts`, public requests return `NextResponse.next()` without reading `request.cookies`, setting response cookies, or reading dynamic route APIs, so statically prerendered guide pages remain static.
- Note: `npm run build` could not complete in this offline sandbox because `next/font/google` failed to reach `fonts.googleapis.com`, so verify the static route indicators (`○` / `●`) and run `e2e/metrics.spec.ts` + `e2e/security.spec.ts` in CI or an online environment.

**Checks:**

- `npx vitest run src/lib/metrics/keys.test.ts src/lib/supabase/export.test.ts src/lib/design/punctuation.test.ts`: pass (3 files, 25 tests — after final edit).
- `npx eslint` on all edited TS/MJS files: pass.
- `npx prettier --write` / `--check` on owned files: pass.
- `npm run typecheck`: pass (`next typegen && tsc --noEmit`, 0 errors).
- `node --check e2e/mock-postgrest.mjs`: pass.
- `npm run build` / Playwright E2E / `supabase test db`: not run to completion here (offline sandbox blocks `fonts.googleapis.com`; no Docker daemon for pgTAP).

**Requests for files I do not own:**

- None.

**Gotchas for the next session:**

- `e2e/metrics.spec.ts` runs against `FIXTURE_URL` (`http://localhost:3250`) and `MOCK_POSTGREST` (`http://127.0.0.1:3259`) with `mode: "serial"` and skips `isMobile` so concurrent tests do not race on `/__metrics`.
