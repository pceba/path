# Handover nav1 R: route skeleton and moves

**Moved (308, `next.config.mjs`):** `/cv` → `/preparacion/cv/revisar`, `/practica` → `/preparacion/practica-ia`,
`/preparacion/<guia>` → `/preparacion/guias/<guia>`, `/preparacion/cv-y-carta` → `/preparacion/cv`, `/semana` → `/empezar`.
**Deleted:** `/semana`, `components/week`, `lib/week`, `semana.spec`, `cuenta/encaje` folder. `/dev/{ui,art}` 404 in production.
**New (outline component `src/components/outline/`):** `/preparacion/{cv,ejercicios,preguntas}`, `/eventos`, `/comunidad`,
`/comunidad/{preguntas,practica-en-pareja,asociaciones,universidades}`. `/preparacion` is the pillar landing (no "En preparación" badges).
`prepHref("cv-y-carta")` returns `/preparacion/cv`; sixth guide `fit-y-comportamiento` added to `PREP_GUIDES`.

## Requests (files I do not own)

1. **A:** `cuenta/page.tsx` still imports `components/week/WeekCard`; typecheck fails until it is removed.
2. **N:** `nav/catalog.test.ts:78` expects the old guide URL; use `prepHref("entrevistas-de-caso")`.
3. **N and unowned (`ui-primitives`, `mobile`, `home` tabs, `motion`, `art`):** specs that open `/dev/ui` or `/dev/art` now get 404
   on `next start`; run them on `next dev` (`test.use({ baseURL: "http://localhost:3100" })`, as `encaje.spec.ts` does).
4. **Unowned:** `plumbing.spec.ts:48` entry `"practica"` → `"preparacion/practica-ia"`; `encaje-v2.spec.ts:106` href → `/preparacion/guias/entrevistas-de-caso`.
5. **Orchestrator:** `ROUTES.cv` → `/preparacion/cv/revisar`, `ROUTES.practice` → `/preparacion/practica-ia`, drop `week`. Add `/alertas` to
   `sitemap.ts` and `a11y.spec.ts` once A lands. `src/app/dev/{encaje,home-v7}` (not my folders) are still served in production.
6. Old paths still in copy (the 308 covers them): `Onboarding.tsx:145`, `home/tools/capture-screens.mjs`, `ui/mobile.test.tsx`, `personas.mdx`, `big-law/proceso.mdx`.

## Checks (`next start -p 5210`)

`lint` 0 errors, `test` 370/371 (request 2), `typecheck` only request 1. Playwright desktop + mobile: a11y, a11y-reduced-motion, cv, practica,
practica-v2, security (a 308 per old path, query kept, `/dev/*` 404), library, preparacion-library, recursos-library, contribuir: 317 passed, 1 skipped.

**Pablo:** the nine outlines use the heading «Qué cubre esta página»; say if you want other wording.
