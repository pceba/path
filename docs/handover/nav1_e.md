# nav1 E: Empezar triage and the "Siguiente paso" band

Branch `claude/nav1-e-empezar-e0aa12`, not pushed.

**What changed.**
`/empezar` is «¿En qué punto estás?»: four plain links (Diagnóstico, Encaje, Preparación, Comunidad),
nothing stored, no account, no Mi semana. Links, not radio plus button: the answer is the destination,
so no JS or state is needed and keyboard and screen readers get four links in order.
`src/components/onboarding/` deleted.
Band: `src/lib/next-step/resolve.ts` (pattern table, `[slug]` segments, max two actions, unit-tested)
and `src/components/next-step/NextStepBand.tsx` (client, `usePathname`), rendered in
`(public)/layout.tsx` after the page and following `--shell-max`. Mapped: every tool, pillar landing,
guide, hub and chapter. No band on `/`, `/empezar`, account, `/entrar`, legal, 404, unknown slugs.
Chapter order and industry names are local constants (importing `content/catalog` would ship it in
every page's bundle); a test checks the names against the catalog.

**Routes.** None added, moved or deleted. These targets 404 until R, H, A merge:
`/preparacion/{cv,cv/revisar,ejercicios,preguntas,practica-ia,guias/*}`, `/eventos`, `/alertas`,
`/comunidad/*`, `/industrias/*/{subsectores,ejercicio}`.

**Requests.** `src/lib/onboarding/` is still imported by `components/account/OnboardingCard.tsx` (A)
and `lib/week` (R deletes): once both merge, delete it. I do not use `ROUTES.cv/practice/week`.

**Checks (port 5240).** typecheck, lint (2 old warnings in `scripts/ux/analyse.mjs`), `npm test`
(400 passed), `empezar` + `next-step` specs on desktop and mobile-375: 44 passed, 30 skipped (the
skeleton pages above skip on 404; re-run after the merge). Visual baselines not touched: the band
changes every mapped page.

**Questions for Pablo.** `/diagnostico` gets a generic band; Neon wants "hub of your #1 industry",
which needs the result in the URL or storage (the quiz stores nothing). `/encaje` shows the band
before a CV is uploaded (Neon: after).
