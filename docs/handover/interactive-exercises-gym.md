# Handover: Interactive Exercises Hub and Case-Math Gym (`/preparacion/ejercicios`)

## Summary

Upgraded `/preparacion/ejercicios` from a bare `OutlinePage` stub into an interactive, zero-AI, zero-account **Ejercicios sin IA** hub featuring a deterministic case-math and finance mental calculation gym (`MathDrill`), an honest index of every industry's exercise chapter, and cross-links to the question bank and BYOK AI practice.

## Owned files changed or created

- `src/lib/exercises/math-drill.ts`: Deterministic Mulberry32 PRNG drill engine covering 4 categories (`margenes`, `crecimiento`, `breakeven`, `estimacion`) plus `mixto`, Spanish number parser (`parseSpanishNumber`) and formatter (`formatSpanishNumber`), and exact/tolerance grading (`checkAnswer`).
- `src/lib/exercises/math-drill.test.ts`: Vitest suite verifying deterministic generation, 100-seed finiteness and cleanliness across all categories, repeat-avoidance, Spanish/English number parsing, and exact/tolerance/near-miss/invalid grading.
- `src/components/exercises/MathDrill.tsx` and `src/components/exercises/math-drill.module.css`: Client component implementing the Stone & Sage (Identity v8) interactive drill card with keyboard-first flow, category `radiogroup`, session telemetry (`Racha`, `Aciertos`, `Mejor racha`), optional 60 s sprint toggle (off by default) with completion summary, instant verdict, and mental-math shortcut panel.
- `src/app/(public)/preparacion/ejercicios/page.tsx` and `src/app/(public)/preparacion/ejercicios/ejercicios.module.css`: Static Server Component combining `Breadcrumbs`, `PageHeader`, `<MathDrill />`, a 2-column industry exercise grid pulling directly from `content/catalog.ts` (`Consultoría` highlighted first as `Interactivo`; the remaining six honestly tagged `En la guía`), and cross-links to `/preparacion/preguntas` and `/preparacion/practica-ia`.
- `e2e/ejercicios.spec.ts`: Playwright suite verifying desktop (1280 px) and mobile (375 px) layout, zero horizontal overflow, full drill interaction (Enter submit + Enter advance, shortcut reveal, category switch, 60 s sprint toggle), industry and cross-links, and WCAG 2.2 AA compliance via `@axe-core/playwright`.

## Architecture & UX decisions

- **SSR hydration safety**: `MathDrill` initializes from a deterministic seed (`DEFAULT_INITIAL_SEED = 101`) so server-rendered HTML and client hydration match with zero flash or layout shift; client interactions generate fresh entropy seeds and avoid immediate question repeats.
- **Zero running cost, zero tracking**: 100% client-side computation with zero cookies, zero `localStorage`, zero network calls, and zero added dependencies.
- **Fact discipline**: Every market-sizing estimation prompt explicitly frames inputs as interview assumptions (`Supón...`, `Asume...`) rather than real-world statistics.
- **Accessibility (WCAG 2.2 AA)**:
  - Light-only Identity v8 tokens from `src/styles/tokens.css` (Newsreader display prompts, Source Sans 3 UI copy, monospace `tabular-nums` figures).
  - Minimum 44 px (`--tap`) tap targets on all controls, keyboard radiogroup arrow navigation, `Enter` submit and `Enter` next-question loop, managed focus transitions (never stealing focus on initial load), milestone-only sprint live announcements, and `prefers-reduced-motion` support.
- **Spanish UI copy hygiene**: Zero em dashes or middle dots anywhere in `src/`, verified by `punctuation.test.ts`.

## Verification run

- `npx prettier --write` on all owned files
- `npx vitest run src/lib/exercises/math-drill.test.ts src/lib/design/punctuation.test.ts src/lib/design/contrast.test.ts`
- `npm run typecheck`
- `npx eslint` on all owned TS/TSX files

## Requests for unowned files

None. All shared tokens, primitives, routes, and catalog entries were used as-is.
