# content/eventos

**Owner:** stream EV (events). Feeds `/eventos` (`src/app/(public)/eventos/`), its filters and the
per-event `.ics` file (`/eventos/ics/<id>`). Code lives in `src/lib/events/` and
`src/components/events/`.

One YAML file, `eventos.yaml`, with one row per event series. A row describes the edition that the
organiser's official page shows today. The file uses the same restricted YAML as
`content/calendario/programas.yaml` (flat rows, scalars only, double-quoted strings, `null`), parsed by
`src/lib/calendar/parse.ts`.

## Rules (AGENTS.md, rules 4 and 8)

- **Official page only.** `source_url` is the organiser's own page (university office, firm careers
  site, the event's own site). No aggregators, no LinkedIn or event portals, no scraping: open the page
  by hand and read it, one page per row.
- **Never infer a date.** `starts` and `ends` are ISO dates and are filled in **only when that page
  states them**. Not from a previous edition, a press summary or a blog. If the page gives only a
  month, or nothing, leave both `null`; the card then says «Fechas en la web oficial». A single-day
  event has `ends` equal to `starts`.
- **No personal data.** Organisers, not people. No contact emails or names of individuals.
- **Only what the page says.** If it does not name the city or the format, leave `city` / `format`
  `null` (the card says so). Put what you could not confirm in the handover, not in the row.

## Fields

| Field                        | Meaning                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------- |
| `id`                         | Lowercase slug, unique, stable (it is the `.ics` URL)                                                   |
| `name`, `organiser`          | As the official page writes them                                                                        |
| `kind`                       | `feria`, `hackathon`, `concurso`, `congreso` or `programa`                                              |
| `industries`                 | Comma-separated slugs from `content/catalog.ts`; `""` = open to all (shown under every industry filter) |
| `city`, `format`             | City as written; `format` is `presencial`, `online` or `hibrido`. `null` when the page does not say     |
| `starts`, `ends`             | ISO dates or `null` (see above)                                                                         |
| `edition`                    | Short label of the edition the dates belong to («HackUDC 2027»)                                         |
| `note`                       | One or two factual sentences in Spanish (tú, no hype), each backed by the same page                     |
| `source_url`                 | Official https page                                                                                     |
| `reviewed_at`, `next_review` | Day you read the page, and when it should be read again (after the next likely announcement, ISO dates) |

The file also carries `reviewer`, `reviewed_at` and `next_review`, shown at the bottom of the page.
Update them when you touch any row.

## Add an entry

1. Open the organiser's official page and read it. Note the dates **exactly as stated** and the city.
2. Copy a row, change every field, keep `reviewed_at` as today. Pick a `next_review` after the next
   expected announcement (for a yearly fair, the month before its usual slot).
3. `npx vitest run src/lib/events` validates unknown industries or kinds, bad or reversed dates, an
   `ends` without `starts`, non-https sources and a `next_review` that is not after `reviewed_at`.
4. Check `/eventos` and `/eventos?industria=<slug>`.

## Review an entry

When `next_review` arrives, re-read the page. If it shows a new edition, **replace** the row's dates,
`edition` and `note` (do not keep both editions) and bump `reviewed_at` / `next_review`. If the page
shows nothing new, only bump the dates. If the page is gone or no longer mentions the event, remove the
row. Events whose last day has passed move on their own to «Ya celebrados» and lose their calendar link.
