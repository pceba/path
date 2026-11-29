# R1 Visual audit: handover

Branch `claude/ws4-r1-ui-audit-7ed33f`. Report: `docs/audit/ui.md` (P0 none, 5 P1, many P2,
plus a cross-cutting section for U1/U2 with `file:line` for every local chip, card, page header,
empty state and filter bar). No code was changed.

- Screenshots: `docs/screenshots/v5/` (209 JPEG, ~25 MB, `metrics.json` has per-page numbers).
  Re-run: `npm run build && npx next start -p 3100`, then `node e2e/capture-v5.mjs`.
- Top fixes for U1: shared `PageHeader` (three h1 sizes today), `FilterChip`, `EmptyState`, one
  card radius; `/encaje` 375 px overflow (native file input in a grid item, needs `min-width: 0`).
- Not captured: posting detail dialog (no postings in a fresh build, compare dialog stands in),
  `/cuenta/*` behind login.
- Requests to other owners: `calendar` copy repeats "Fechas aún no publicadas" ~30 times (R4/content).
- Note for the repo: JPEG instead of PNG to keep the folder at ~25 MB.
