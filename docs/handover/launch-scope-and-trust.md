# Handover: Launch scope and trust (Brief 03)

## Files created or modified

- `src/lib/seo/indexing.ts` (new): exports `INDEXED_INDUSTRIES = ["consultoria"] as const` and `isIndexablePath(path: string): boolean`.
- `src/lib/seo/indexing.test.ts` (new): unit tests covering `INDEXED_INDUSTRIES`, `isIndexablePath` edge cases, and `sitemap.paths()` filtering.
- `src/app/sitemap.ts`: filters `paths()` through `isIndexablePath`, omitting non-indexed industry hubs and chapters.
- `src/app/(public)/industrias/[slug]/page.tsx`: adds `robots: { index: false, follow: true }` in `generateMetadata` when `!isIndexablePath(...)` and renders the editorial status line (`styles.hubMeta`) directly under `GuideHero` on non-indexed industry hubs.
- `src/app/(public)/industrias/[slug]/[seccion]/page.tsx`: adds `robots: { index: false, follow: true }` in `generateMetadata` when `!isIndexablePath(...)`.
- `src/components/marketing/LogoWall.tsx` and `src/components/marketing/logo-wall.module.css`: replaced SVG mask marquee with a calm editorial directory grouped by industry (`Empresas de cada industria`), using `config/logos.yaml` via `loadLogos()`, Newsreader serif firm nameplates on `--color-surface`, Source Sans 3 sector rails, hairline dividers, zero images, zero links, zero motion, and clean wrapping down to 375 px.
- `src/components/marketing/logos.test.ts`: updated tests to validate `groupFirmsByIndustry` coverage alongside `config/logos.yaml` integrity.
- `src/components/ui/Footer.tsx` and `src/components/ui/site-data.ts`: replaced the open-source copy with `Path es una guía gratuita hecha desde España. Cada dato lleva su fuente.`, updated the base line to `Contenidos bajo licencia abierta. Sin publicidad encubierta.`, and removed `Código en GitHub` from `FOOTER_GROUPS`.
- `src/app/(public)/contribuir/page.tsx`: removed open-source and public GitHub issue copy/links; reads `process.env.NEXT_PUBLIC_CONTACT_EMAIL` for `mailto:` CTAs and link, falling back to `Escríbenos desde la página de contacto que publicaremos en el lanzamiento.` when unset.
- `src/components/practice/ChatPanel.tsx`: added the AI Act art. 50 transparency notice directly above the conversation log in `Bubbles`, styled with `tokens.css` variables.
- `src/components/cv-review/CvReview.tsx`: added the same AI Act art. 50 transparency notice (visible above the fold on 375 px in the active flow and immediately below the result heading when a review finishes).
- `e2e/launch-scope.spec.ts` (new): verifies sitemap exclusion, `noindex` meta, non-indexed hub status line, text-only grouped logo wall, footer without GitHub links, and AI Act label visibility + WCAG 2.2 AA axe checks on both AI tools.
- `e2e/contribuir.spec.ts` and `e2e/home-v7-sections.spec.ts`: updated assertions for the new `/contribuir` and `LogoWall` behavior.

## Checks run

- `npx prettier --write` on all owned files (including this handover).
- `npx vitest run src/lib/seo/indexing.test.ts src/components/marketing/logos.test.ts src/lib/design/punctuation.test.ts src/lib/design/contrast.test.ts src/components/ui/ui.test.ts(x)` and full `npm test`: 49 test files passed (499 tests passed, 11 Supabase RLS skipped locally).
- `npm run typecheck` (`next typegen && tsc --noEmit`): passed.
- `npm run lint`: passed.
- Note: `npm run build` and Playwright E2E execution against port `5940` were left to the integration step to avoid workspace `.next` build conflicts during parallel execution.

## Requests for unowned files

1. `src/components/ui/index.ts` (line 28): still re-exports `REPO_URL` from `./site-data`. Because that file is unowned, `REPO_URL` remains exported in `src/components/ui/site-data.ts` to keep TypeScript green; remove `REPO_URL` from both files in a follow-up cleanup.
2. Unowned E2E specs expecting old copy/sitemap scope that will need updating in integration:
   - `e2e/plumbing.spec.ts` (line 20): asserts `/industrias/banca-de-inversion/proceso` is present in `/sitemap.xml` (now excluded by `INDEXED_INDUSTRIES`).
   - `e2e/header.spec.ts` (line 312): asserts the footer contains a `Código en GitHub` link.
   - `e2e/home-product.spec.ts` (line 24): queries the logo wall region by its old heading `Empresas que analizan las guías`.
