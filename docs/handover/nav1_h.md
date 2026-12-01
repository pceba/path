**H, industry hub template, done.** Six hubs on one template, ten chapters each (`SECTION_SLUGS`). `estrategia` is now `consultoria/subsectores`,
`caso-practico` is `ejercicio`; old slugs 308 inside the route (`LEGACY_SECTIONS`). 38 new MDX outlines
(`export const outline = true`: no facts, sources or review stamp); PE, DS, IA got a `meta.ts` with `null` dates.
Hub: header, chapters (7 numbered + 2 annexes), tools (`components/industries/hub`), exercise. `/industrias` has no labels.

**`?industria=` ignored today:** `/encaje`, `/eventos`, `/preparacion/cv`, `/preparacion/preguntas`,
`/preparacion/practica-ia`, `/comunidad/preguntas`, `/comunidad/practica-en-pareja`, `/comunidad/asociaciones`.
Read: `/calendario` (slug). `/ofertas` reads it only as the engine name (`consulting`, `investment-banking`), so the
hub sends that; if A makes it accept the slug, change `hub/tools.ts`.

**Requests (files I do not own):**

- R: `sitemap.ts:30` drop the `status === "live"` filter (all 60 chapters exist); `a11y.spec.ts:29,33`
  `caso-practico`→`ejercicio`, `estrategia`→`subsectores`, add the new chapters; `practice/modes.ts:75` → `/ejercicio`.
- N: `nav/catalog.test.ts` fails 3 tests: l.23-26 (preparing industries now have 10 sections), l.33 and 59
  (`estrategia` is a legacy slug, not a segment), l.65-68 (no industry without sections). `palette-data.ts:55`
  «En preparación», `Header.tsx:48` «Pronto» (`status` stays as data only).
- Unowned: `lib/compare/data.ts:128` source → `consultoria/subsectores` (fails `compare/data.test.ts`);
  «Guía en preparación» (`data.ts:32`, `CompareView.tsx:108,149`, `Quiz.tsx:201`) → «Sin datos citados» (my spec accepts
  both); `lib/match/skills-data.ts:68` → `ejercicio`. Delete unused `marketing/IndustryFilter.tsx` + css (sandbox refused me)
  and the dead `.fact[data-live]` rule. `visual.spec.ts` baselines for `/industrias*` change.

**Checks (5230):** typecheck, lint, vitest (only the 4 above fail), Playwright consulting, banca-de-inversion, big-law,
guide (TOC of all 60 chapters), industrias-compare, desktop and mobile-375. **For Pablo:** chapter 5 keeps «Empresas en
España» (Neon: «Tipos de empresas»); outline-only industries hide review dates. OK?
