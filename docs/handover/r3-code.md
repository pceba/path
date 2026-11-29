# R3 Code health: handover

Branch `claude/ws4-r3-code-health-09da60`, not pushed. Report: `docs/audit/code.md`.

- Fixed the flaky `consulting.spec.ts` "proceso lists": hydration race with `SourcesDisclosure`
  (details opens after hydration on desktop; the test clicked it closed). Test now branches on viewport.
- Deleted `nav/PrevNext.tsx` and 13 dead CSS rules (`nav.module.css`, `industrias.module.css`).
- First Load JS: every route 152-166 kB gzip, none over 200 kB, no route pulls WASM in First Load.
- `/ofertas` lazily downloads the WASM engine when a profile is saved and sort is "encaje": decision for U-wave.
- Duplicated helpers (dates, localStorage wrappers, industry labels) only reported, with proposed homes.
- Unsure, not deleted: `RecruitingCalendar` in `industries/consulting/GuideVisuals.tsx` (no importer).
- Worktree needed `npm ci` (no `node_modules`). Kill orphan servers on :3000/:3100 before e2e.
