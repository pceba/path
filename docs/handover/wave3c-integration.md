# Wave 3C Handover: End-to-End Integration

## Scope Completed

Integrated Wave 1, Wave 2, and Wave 3A/3B deliverables across Path's navigation, sitemap, command palette, SEO structured data, industry guide footers, contextual `?industria=` tool routing, D16(b) Gemini BYOK guidance, and E2E specs.

## Files Modified

- `src/components/ui/site-data.ts`: removed unused `REPO_URL`; added `companies`, `editorialBoard`, `accessibility`, and `sponsorship` to `ROUTES`; added `Consejo editorial`, `Empresas`, `Accesibilidad`, and `Patrocinio` to the `"Path y legal"` footer group while preserving auth and existing legal links.
- `src/components/ui/index.ts`: removed deprecated `REPO_URL` re-export.
- `src/app/sitemap.ts`: added `/empresas`, `/consejo-editorial`, `/legal/accesibilidad`, and `/legal/patrocinio` to `STATIC_ROUTES`.
- `src/components/nav/palette-data.ts`: indexed `Consejo editorial` and `Empresas` under `"Comunidad"` with search keywords, and `Accesibilidad` and `Patrocinio` under `"Legal"`.
- `src/app/(public)/page.tsx`: rendered `organizationJsonLd()` and `websiteJsonLd()` via `<JsonLd>`.
- `src/app/(public)/industrias/[slug]/page.tsx`: added canonical URL in `generateMetadata`, rendered `breadcrumbJsonLd(...)`, and added `<ErrorReportLink>` at the bottom of the industry hub.
- `src/app/(public)/industrias/[slug]/[seccion]/page.tsx`: added canonical URL in `generateMetadata`, rendered `breadcrumbJsonLd(...)` and `articleJsonLd(...)`, and added `<ErrorReportLink>` in the chapter footer after `ReviewedBy`.
- `src/app/(public)/preparacion/cv/revisar/page.tsx` and `src/components/cv-review/CvReview.tsx`: added `?industria=` `searchParams` validation against `INDUSTRIES` and `initialIndustry` state initialization in `CvReview`.
- `src/app/(public)/preparacion/practica-ia/page.tsx`: added `?industria=` fallback mapping when `?modo=` is omitted (`consultoria`, `tecnicas`, `fusiones`, `comportamiento`) and updated the BYOK cost/privacy bullet for EEE Gemini paid keys (D16b).
- `src/lib/byok/providers.ts`: updated `PROVIDERS.gemini.blurb` and `PROVIDERS.gemini.steps[2]` to recommend a paid Gemini key in the EEA with commercial data terms and billing cap.
- `e2e/plumbing.spec.ts`: switched sitemap chapter check to `/industrias/consultoria/proceso` and verified `/empresas` and `/consejo-editorial`.
- `e2e/header.spec.ts`: replaced GitHub footer assertion with an explicit check for zero `github.com` links in the footer and verified `Consejo editorial`, `Empresas`, `Accesibilidad`, and `Patrocinio`.
- `e2e/home-product.spec.ts`: updated logo wall region matcher to `/Empresas de cada industria/`.

## Verification

- `npx prettier --write` on all modified files
- `npm run typecheck` (passed)
- `npm test` (passed, including `punctuation.test.ts`, `palette.test.ts`, `byok.test.ts`, `structured-data.test.ts`, `error-report.test.tsx`)
- `npm run lint` (passed)
