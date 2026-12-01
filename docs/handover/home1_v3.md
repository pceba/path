**V3, Emprendimiento as an industry and no fixed count, done.** `/industrias/emprendimiento` and its ten outline chapters
(`content/industrias/emprendimiento/`, null dates, no facts) render on the shared template; cover `venture` in `art/cover.ts`.
Shown in menu, palette, `/industrias` map and compare, home section, Empezar, next-step names, calendar and recursos filters.

**Engine-less industry:** `Industry.rust` is now optional (`engineIndustry(slug)` helper); `RustIndustry`, Encaje, Diagnóstico, alerts
(`lib/alerts/industries.ts`), tracker types and `skills-build` keep the engine's six. Where it shows: hub «Ofertas» opens `/ofertas`
unfiltered (`hub/tools.ts`); `skills.test.ts` skips it; compare cells say «Sin datos citados»; the card and hub header have no
photo, so `IndustryCard` and `GuideHero` draw the cover (`INDUSTRY_NOTES.photo` optional). No postings filter, no quiz entry.

**No count:** «seis» removed from copy (map title, descriptions, menu «Mapa de las industrias», Empezar, CV, ejercicios, asociaciones,
next-step label) and from the «Compara las seis industrias» link in 9 outline MDX; tests now derive from `INDUSTRIES`
(`art`, `guide`, `header`, `diagnostico` uses `QUIZ_INDUSTRIES`, `nav/*`, `hub`, `cv-review`, `quiz`). Grids already wrap (3, 3, 1).

**Checks (5430, desktop + mobile-375):** tsc, eslint (0 errors), vitest, prettier on changed files; Playwright guide, industrias-compare
(new test: every industry on map and compare), art, diagnostico, header, empezar, next-step, encaje-public, calendario, cv, recursos,
preparacion-library, a11y, shell, mobile: all pass. `docs/screenshots/home1/v3-*-after-1280.png` (no «before»: same pages without the card).

**Requests (files I do not own):**

- V1 `Hero.tsx`: `PHRASE: Record<IndustrySlug, string>` needs `emprendimiento` or typecheck fails (messaged V1); `HERO_ENTRIES` line «Seis guías».
  `e2e/home.spec.ts:91` «Mapa de las seis industrias» → «Mapa de las industrias» (fails today); l.16, 25 titles say «six».
- V2 `RouteSection` «Seis paradas»; `e2e/home-v7-sections.spec.ts:81-102` (skipped here) expects 6 cards and 6 photos: use `INDUSTRIES.length`
  and expect photos only for entries with one (`INDUSTRY_NOTES`).
- Edited outside the brief (needed to compile or to not show «seis»): `guide/GuideHero.tsx`, `lib/match/skills.test.ts`, `lib/compare/data.ts`,
  `app/(public)/dev/art/page.tsx`, the 9 MDX links, `nav/palette.test.ts`.
- Also: `lib/alerts/industries.ts` and the DB enum need Emprendimiento when the engine gets it.

**Questions for Pablo:** a photo for the home card (credit in `docs/credits.md`), else the cover stays; `status: "preparing"` for the hub OK?
