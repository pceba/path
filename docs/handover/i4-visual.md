# I4 Visual regression + review (wave 5b)

Branch `claude/w5b-i4-visual-a64652`. Nothing pushed.

- `e2e/visual.spec.ts`: 12 routes × 375/1280 × light/dark (48 tests), first viewport,
  reduced motion, `time, [data-volatile]` masked. Opt-in: `VISUAL=1`; desktop project only.
  `/ofertas`, `/encaje` use the fixture server (`VISUAL_FIXTURE_URL`, default `localhost:3250`).
- Baselines: `e2e/visual.spec.ts-snapshots/win32/` (3.7 MB). Linux baselines don't exist, so CI
  skips the spec. To add them: run with `--update-snapshots` on Linux and commit `linux/`.
  Two consecutive runs on win32 were identical (48/48).
- `playwright.config.ts`: only `snapshotPathTemplate` (`{platform}`) and `expect.toHaveScreenshot`
  defaults added; webServer entries untouched.
- `docs/screenshots/v6/`: 188 captures + `metrics.json` (`e2e/capture-v5.mjs` reused as is;
  fixture routes recaptured from the fixture server).
- `docs/audit/ui-v6.md`: review. Haiku pass was partial and two of its claims were wrong; see
  "Rejected". Top findings: three h1 scales, `/encaje` file input unstyled/English, announcement
  bar, `/practica` surfaces, `/calendario` card repetition.
- Requests to other owners: items 1-5 in `ui-v6.md` (components outside I4).
- Undone: the full `npx playwright test` chain was not run by this stream (other streams own
  those folders); only `visual.spec.ts` plus typecheck/lint/prettier.
