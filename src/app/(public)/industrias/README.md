# src/app/(public)/industrias

**Owner:** WS-A Design system + shell (M1); restyled by Phase 3 P2 (2026-11-30)

- `page.tsx`: the industry map (wide layout): the same six photo cards as the home (`IndustryCard`
  plus `INDUSTRY_NOTES` photos), filter chips, one "Comparar" button per card, the comparison.
- `[slug]/page.tsx`: an industry's own page: guide hero with its photo, then "La guía, en orden" as
  an editorial index (`GuideIndex`), segments, related preparation.
- `[slug]/[seccion]/page.tsx`: a guide page: hero, section rail, article at reading measure
  (`--measure`), "En esta página" rail, sources, pager. The reading progress is the route line
  under the header (`ReadingProgress`).
- Styles for the guide pages live in `src/components/guide/guide.module.css`; the hub has
  `hub.module.css`.

Only the owning stream edits this folder. Anything else is a request in the PR description. See `docs/ownership.md`.
