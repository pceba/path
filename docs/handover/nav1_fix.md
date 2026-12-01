# nav1 fix: integration of R + H + E + A + N (on main 308e211)

Test-only fixes except one product bug. No visual snapshots touched, no a11y/security assertion weakened.

- **Product bug:** `src/app/layout.tsx` `<html suppressHydrationWarning>`. The pre-hydration script sets `data-session`; the server can't know it, so every page logged a hydration error under `next dev` (its overlay POSTs `__nextjs_original-stack-frames`, which broke the "no POST" check in `encaje.spec.ts`).
- **"Siguiente paso" band** (an `aside` with an h2/h3): heading-count locators now use `h2:not(aside h2)` (`consulting`, `guide:116`, `library:46`, `recursos-library`, `preparacion-library`). `recursos-library` also excludes the mobile "Filtros" dialog h2.
- **Two links "Proceso de selección"** (`library:4`): `.first()`.
- **Moved routes:** `practica-v2:102` expects `/industrias/consultoria/ejercicio`.
- **Two «Encaje» links** (`security:115`): scoped to `navigation "Por dónde empezar"` (hero list).
- **`/dev/*` is 404 under `next start`:** `art`, `motion` (both tests), `encaje` use `DEV_URL` (default 3100) and skip when `BASE_URL` is set without `DEV_URL`, like `home.spec.ts`.
- **`art:142`:** the new shell adds 9 icons outside `<main>`; the count is now the gallery inside `<main>` (36 + 57 + 8). Foreign/external checks still cover all svgs.

Run: `BASE_URL=http://localhost:5310 DEV_URL=http://localhost:5311 npx playwright test` (own `next start -p 5310` + `next dev -p 5311`).
Not run: the CI `supabase-rls` job, and the fixture server (3250) specs.
