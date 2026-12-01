# nav1 E: Empezar triage and "Siguiente paso" band

Branch `claude/nav1-e-empezar-e0aa12`, not pushed.

**Changed.** `/empezar` is «¿En qué punto estás?»: four plain links (Diagnóstico, Encaje,
Preparación, Comunidad), nothing stored, no Mi semana. Links, not radio plus button: the answer is
the destination, so no JS or state, and keyboard and screen readers get four links in order.
`src/components/onboarding/` deleted. Band: `src/lib/next-step/resolve.ts` (pattern table, max two
actions, unit-tested) and `src/components/next-step/NextStepBand.tsx` (client, `usePathname`) in
`(public)/layout.tsx` after the page. No band on `/`, `/empezar`, account, `/entrar`, legal, 404s.
Chapter order and industry names are local constants (`content/catalog` would ship in every
bundle); a test checks them against the catalog.

**Routes.** None added or moved. Targets that 404 until R, H, A merge: `/preparacion/{cv,
cv/revisar,ejercicios,preguntas,practica-ia,guias/*}`, `/eventos`, `/alertas`, `/comunidad/*`,
`/industrias/*/{subsectores,ejercicio}`.

**Requests.** `src/lib/onboarding/` is still imported by `components/account/OnboardingCard.tsx`
(A) and `lib/week` (R deletes): delete it after both merge.

**Checks (5240).** typecheck, lint, `npm test` (400 passed), `empezar` + `next-step` specs on
desktop and mobile-375: 44 passed, 30 skipped (skeleton pages skip on 404; re-run after merge).
Visual baselines untouched; the band changes every mapped page.

**For Pablo.** `/diagnostico` gets a generic band (Neon wants "hub of your #1 industry", but the
quiz stores nothing); `/encaje` shows it before a CV is uploaded (Neon: after).
