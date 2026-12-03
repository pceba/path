# Handover: SEO structured data, Consejo editorial, ErrorReportLink, and Launch Check

## Scope completed

- **E10 Structured data and canonical helpers**:
  - `src/lib/seo/structured-data.ts`: `canonicalUrl`, `organizationJsonLd`, `websiteJsonLd`, `breadcrumbJsonLd`, `articleJsonLd`, and `serializeJsonLd` (escapes `<` as `\u003c`).
  - `src/components/seo/JsonLd.tsx`: Server Component rendering `<script type="application/ld+json">`.
  - `src/lib/seo/structured-data.test.ts`: 8 Vitest tests covering canonical normalization, every Schema.org builder, 1-based breadcrumb positions, and `<script>` XSS neutralization.
- **E12 Reader error feedback (`ErrorReportLink`)**:
  - `src/components/guide/ErrorReportLink.tsx` and `src/components/guide/error-report.module.css`: accessible feedback bar (`44px` minimum tap target via `--tap`) linking to `mailto:` with pre-filled encoded subject/body when `contactEmail` or `NEXT_PUBLIC_CONTACT_EMAIL` is set, or `/contribuir` when unset.
  - `src/components/guide/error-report.test.tsx`: 4 Vitest tests via `react-dom/server` (`renderToStaticMarkup`) verifying `/contribuir` fallback, whitespace fallback, prop `mailto:`, and `NEXT_PUBLIC_CONTACT_EMAIL` env fallback.
- **E09 Editorial transparency page (`/consejo-editorial`)**:
  - `src/app/(public)/consejo-editorial/page.tsx` and `consejo-editorial.module.css`: static Server Component with Spanish metadata, canonical link, `BreadcrumbList` and `Article` JSON-LD, evidence tiers (1 to 4 plus rejected sources callout), review cadence (`reviewed_at` / `next_review` and stale warning policy), honest notice that 2027 launch reviewer seats are currently being staffed (zero invented names/dates), editorial separation summary linking to `/legal/patrocinio`, reviewer recruitment CTA (`/contribuir` or `mailto:`), and `ErrorReportLink`.
  - `e2e/editorial.spec.ts`: Playwright + axe-core checks at `1280x800` and `375x812` for H1 visibility, `/legal/patrocinio` link, zero horizontal overflow, and zero axe violations.
- **E13 Launch go/no-go validator**:
  - `scripts/ops/launch-check.mjs`: zero-dependency Node script exporting `runLaunchChecks(rootDir, env, options)` and a CLI table reporter (`--strict` or `LAUNCH_CHECK=1` fails on unresolved legal placeholders; normal mode warns).
  - `scripts/ops/launch-check.test.mjs`: 5 `node:test` cases covering passing repos, normal/strict/env placeholder modes, expired `security.txt`, unreviewed/preparing guides in `INDEXED_INDUSTRIES`, missing AI Act labels, missing legal routes, missing CSP/security headers, and banned punctuation.

## Requests for unowned files

- **Indexing vs. reviewer status**: Running `node scripts/ops/launch-check.mjs` against the workspace currently reports `[FAIL] seo-indexing` because `src/lib/seo/indexing.ts` lists `consultoria` in `INDEXED_INDUSTRIES` while `content/industrias/consultoria/meta.ts` still has `reviewer: "founder"`. Before launch, either keep `INDEXED_INDUSTRIES` empty until named external reviewers sign off or update `meta.ts` once reviewed.
- **Shared integration**: Wire `ErrorReportLink` into industry guide chapter footers and `JsonLd` (`organizationJsonLd`, `websiteJsonLd`, `articleJsonLd`, `breadcrumbJsonLd`) into layout/guide pages in their owning streams.
- **Note on test environment**: `jsdom` and `@testing-library/react` are not installed in `node_modules`, so `error-report.test.tsx` uses `react-dom/server` (`renderToStaticMarkup`) with zero extra dependencies.
