# Clubs Directory, Club Toolkit & Per-Industry Events `.ics` Feed

## Files changed

- `content/comunidad/clubs.ts` (new): Typed `ClubEntry` schema and empty `CLUBS` array until the first Spanish student clubs verify via PR.
- `src/app/(public)/comunidad/asociaciones/page.tsx`: Upgraded `/comunidad/asociaciones` with `Breadcrumbs`, `PageHeader`, the 4-card free club toolkit (`01`..`04`), the 90-minute Case Night facilitation script (`0-15 min`, `15-55 min`, `55-75 min`, `75-90 min`) with expandable `<details>` checklist/rubric, verified directory (`CLUBS` cards or honest `EmptyState`), and `.inverse` CTA band (`mailto:` via `NEXT_PUBLIC_CONTACT_EMAIL` or fallback to `/contribuir`).
- `src/app/(public)/comunidad/asociaciones/asociaciones.module.css` (new): Token-only responsive layout (375 px mobile to desktop), 44 px tap targets, focus-visible rings, and `.inverse` CTA styling.
- `src/lib/events/ics.ts`: Extracted shared `buildVeventLines`/`formatStamp` helpers and added `buildEventsIcs(events, calendarName, stamp?)` producing RFC 5545 `VCALENDAR` feeds with `X-WR-CALNAME` and CRLF endings.
- `src/lib/events/events.test.ts`: Added unit tests for `buildEventsIcs` (wrapper, multiple `VEVENT`s, undated event omission, empty list, comma/semicolon/newline escaping).
- `src/app/(public)/eventos/ics/industria/[slug]/route.ts` (new): `GET` route validating `"todas"` or an `INDUSTRIES` slug (404 otherwise), filtering upcoming dated events via `todayInSpain()`, and returning `text/calendar; charset=utf-8` with `Content-Disposition: attachment; filename="path-eventos-<slug>.ics"`.
- `src/app/(public)/eventos/page.tsx`: Added discreet `.ics` download link reflecting the active industry filter or `"todas"`.
- `e2e/asociaciones.spec.ts` (new): Playwright tests for `/comunidad/asociaciones` (desktop + 375 px, overflow, axe) and `/eventos/ics/industria/[slug]` + `/eventos` download link.

## Verification

- `npx vitest run src/lib/events/events.test.ts src/lib/design/punctuation.test.ts`: 28/28 passed.
- `npm run typecheck`: passed (`next typegen && tsc --noEmit`).
- `npx eslint` on owned TS/TSX files: passed with no errors.
- `npx prettier --write` run on all owned files.
- `e2e/asociaciones.spec.ts`: written; full Playwright/server execution should be run in the integration environment.
