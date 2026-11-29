# P1 polish + I7 leftovers: handover

Branch `claude/w6-p1-polish-a09d78` (not pushed). Checked with a `next start` on 4520 (4500 and 4510 were
held by stale servers: 4510 is mine from this session and cannot be killed from here).

- **One-click unsubscribe**: `POST /alertas/baja/unsubscribe` (`route.ts`). Token from the query (how mail
  clients send it: they POST `List-Unsubscribe=One-Click` to the header URL) or a form field; same RPC as the
  page action; 400 bad token, 503 server failure, 200 otherwise; no GET. `resend.rs` sends
  `List-Unsubscribe: <…/alertas/baja/unsubscribe?token=…>` + `List-Unsubscribe-Post` (`one_click_url` + test).
  Email body link is unchanged (confirm page). cargo fmt/clippy/test on `cw-alerts` green.
- **alerts.yml**: runs on `workflow_run` of `postings`, only when it succeeded AND was the scheduled run
  (a manual postings dry run never triggers a send); manual dispatch kept; `ALERTS_LIVE` guard untouched. No cron.
  `workflow_run` only fires from the default branch, so it takes effect after merge.
- **Icons**: header (search, menu, close, chevron) and library `TypeIcon` now use `Icon`; new names
  `chevron-down`, `type-*` (8) in `shapes.ts`. Bento already used `ToolIcon`/`Icon` (nothing inline left).
- **PageHeader**: `page` = reading pages (a guide, legal); `tool` = tools, listings, account, 404.
  `/ofertas /recursos /preparacion` and the `(account)` pages moved page → tool. Mapping in `ui/README.md`.
- **Announcement**: dismissible (`path.announcement.v1`, id-based, pure parse in `announcement-state.ts`),
  inline script sets `<html data-announcement="off">` before paint (no flash/CLS), lifted panel colours via
  `.inverse`, hidden under 40 rem except on `/` and `/industrias`.
- **/calendario**: "Programas que seguimos" grouped by industry (h3 group + count, h4 firm, one official link).
- **CommandPalette**: loaded on first open (`PaletteHost` in `Header.tsx`, preloaded on hover/focus), mounted
  closed then opened a frame later (opening it mounted-open hid the bottom bar via its "typing" rule).
- **OG**: industry guides use a light card (`industrias/[slug]/og-light.tsx`, tokens' light values).

Outside owned files (minimal): `size="tool"` one-liners in 8 route pages; `e2e/art.spec.ts` (icon count
36+67+8), `e2e/ui-primitives.spec.ts` (H1 mapping; breadcrumb pages excluded from the offset check);
new `e2e/polish.spec.ts`. Undone: visual baselines (`VISUAL=1`) not regenerated; stale
`src/middleware.ts` mentions from I5 untouched; `docs/ownership.md` not updated.
