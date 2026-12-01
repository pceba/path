---
slug: aggregate-counters
model: deepseek-v4-pro
reviewer: agy
needs-decisions: [D10]
deps-approved: false
port: 5960
owned:
  - supabase/migrations/*_metrics_daily.sql # new, one file
  - supabase/tests/database/metrics.test.sql # new
  - src/proxy.ts
  - src/lib/metrics/** # new
  - e2e/metrics.spec.ts # new
  - src/lib/supabase/export.test.ts # only if its guard needs the new table listed as non-personal
read-only:
  - node_modules/next/dist/docs/** # read the proxy guide before coding
  - docs/strategy/04-data-architecture.md
  - docs/strategy/05-privacy-and-compliance.md
  - next.config.mjs
---

# Aggregate page counters without tracking

## Why

Path needs honest numbers (visits per industry page, launches of each tool) for the launch
targets and for employers (`20` §2), without cookies, scripts, IPs or user ids (`04` §6, D10).
Counting on the server, from the request the browser makes anyway, reads nothing from the device.

## Do

1. Read the Next 16 proxy (middleware) guide in `node_modules/next/dist/docs/` first. Note in the
   handover how `waitUntil` (or its equivalent) works there and whether a wider matcher changes
   caching of static pages. **If it would make static pages dynamic, stop and ask.**
2. Migration: table `public.metrics_daily` with columns `day date`, `key text`,
   `count bigint not null default 0` and primary key `(day, key)`; RLS on, no grants to `anon`/`authenticated` except `execute` on a
   `security definer` function `bump_metric(p_key text)` that accepts only keys matching
   `^(page|tool):[a-z0-9/_-]{1,80}$` and upserts `count + 1` for `current_date`. pgTAP tests: anon
   cannot select the table; invalid keys are rejected; two calls give 2.
3. `src/lib/metrics/keys.ts`: map a pathname to a key with **route groups only** (for example
   `page:/industrias/consultoria`, `page:/industrias/consultoria/proceso`, `tool:encaje`,
   `tool:practica-ia`); unknown paths, `/cuenta/*`, `/api/*`, assets and query strings are not
   counted. Unit tests (Vitest).
4. `src/proxy.ts`: widen the matcher to public pages (exclude `_next`, static files, images,
   `/api`, `/cuenta` keeps its current auth behaviour unchanged), and for counted paths fire the
   RPC without delaying the response. Do not read or forward IP, user agent, referrer or cookies.
   If Supabase variables are missing, do nothing.
5. `e2e/metrics.spec.ts` against the mock PostgREST (port 5960): visiting a guide page calls
   `bump_metric` once with the expected key; visiting `/cuenta` or an asset does not; the
   response carries no new cookie.

## Do not

- Add any client-side script, beacon, cookie or storage.
- Store anything that identifies a person or a device.

## Done when

- Specs and pgTAP tests pass; the security spec still passes (headers and CSP unchanged).
- A production build keeps the guide pages static (check the build output).

## Checks

```powershell
npm run typecheck; npm run lint; npx prettier --check .; npm test
npm run build; npx next start -p 5960
$env:BASE_URL="http://localhost:5960"; npx playwright test e2e/metrics.spec.ts e2e/security.spec.ts
node scripts/agent/check-ownership.mjs docs/strategy/17-agent-briefs/06-aggregate-counters.md
```

## Stop and ask if

- The proxy cannot count without making static pages dynamic, or adds more than ~50 ms.
- The export/delete guard flags the table as user data (it is not: no `user_id`).
