# Handover: `/empresas` Commercial Landing Page (E19) and Sponsorship Components (E20)

## Scope Delivered

1. **Feature Flag Helper (`src/lib/flags.ts`, `src/lib/flags.test.ts`)**
   - `isSponsorshipsEnabled(env?)`: returns `true` only when `NEXT_PUBLIC_SPONSORSHIPS_ENABLED === "true"`, defaulting to `false` for unset or non-matching values.
   - Reads `process.env.NEXT_PUBLIC_SPONSORSHIPS_ENABLED` statically when called without arguments so Next.js client bundling can inline it cleanly, while accepting an explicit `env` record for deterministic server and unit tests.

2. **E20 Sponsorship System (`src/components/sponsorship/`)**
   - `SponsoredCard.tsx` + `sponsored-card.module.css`:
     - Defines `SponsoredPlacement` and `SponsoredKind` (`"programa" | "evento" | "reto"`).
     - Always renders a high-contrast `Patrocinado` badge (`role="note" aria-label="Contenido patrocinado"` using `--color-support` fill + `--color-support-contrast` ink), sponsor name, title, concise description, and an external CTA link with `target="_blank" rel="sponsored noopener noreferrer"` and a 44 px minimum tap target.
   - `SponsoredSlot.tsx`:
     - Pure helper `selectActivePlacements(placements, { industrySlug, now })` filters out placements before `startsAt`, after `expiresAt`, or with invalid/inverted dates; filters by `industrySlug` when supplied; deduplicates by `id`; and enforces `MAX_PLACEMENTS_PER_PAGE = 3`.
     - `SponsoredSlot` returns `null` when sponsorships are disabled or no active placements match, otherwise renders `<aside aria-label="Programas y eventos patrocinados">` with a link to `/legal/patrocinio`.
   - `sponsored.test.tsx`: Vitest tests verifying default-off flag suppression, enabled rendering with `Patrocinado` badge + `rel="sponsored noopener noreferrer"`, date window enforcement, industry filtering, and strict 3-item cap.

3. **E19 Flagship `/empresas` Page (`src/app/(public)/empresas/page.tsx`, `empresas.module.css`)**
   - Static Server Component following Identity v8 tokens (`src/styles/tokens.css`, Newsreader display headings, Source Sans 3 body, hairline editorial rhythm, Stone and Sage palette, and `.inverse` closing CTA panel).
   - Sections:
     - `PageHeader` hero (`Para empresas y organizaciones`) with spring pilot CTA and anchor link to formats.
     - 3-column value pillars strip (`Audiencia en contexto`, `Medición limpia sin rastreo`, `Independencia que genera confianza`).
     - Factual 7-industry directory read from `content/catalog.ts`, transparently explaining that live server-side aggregate counts are shared during the pilot call (zero invented traffic or subscriber counts).
     - 4 numbered collaboration formats (`01`..`04`): featured programme/event (max 3 per industry), Path Semanal slot, Reto Path with partner clubs, and free spring pilot for 5 firms (zero EUR list prices published before season two).
     - 2-column editorial firewall contrast block («Qué puedes patrocinar» vs «Líneas rojas que nunca vendemos») linking directly to `/legal/patrocinio`.
     - 4-item reporting deliverables breakdown (server-side industry views, outbound link clicks, aggregate opt-in segment subscribers, automatic expiry schedule).
     - Dark `.inverse` closing CTA band using `process.env.NEXT_PUBLIC_CONTACT_EMAIL` (`mailto:` with subject `Piloto empresas en Path`) and clean fallback linking to `/contribuir` when unset.

4. **E2E Coverage (`e2e/empresas.spec.ts`)**
   - Playwright + axe-core WCAG 2.2 AA check at desktop (`1280x800`) and mobile (`375x812`), verifying H1 visibility, `/legal/patrocinio` link, absence of `{{` placeholders and EUR list prices, and zero horizontal overflow.

## Requests for Unowned Files (Wave 3 Wiring)

- **`src/components/ui/site-data.ts`**: add `employers: "/empresas"` to `ROUTES`, expose `/empresas` in `FOOTER_GROUPS` (and optional header navigation if desired).
- **`src/app/sitemap.ts`**: include `/empresas` in the generated sitemap.
- **Industry & Calendar pages**: mount `<SponsoredSlot placements={...} industrySlug={industry.slug} />` once placement data and `/legal/patrocinio` are live.
- **`.env.example`**: document `NEXT_PUBLIC_SPONSORSHIPS_ENABLED=false` (commented / off by default).
- **`/legal/patrocinio`**: ensure the route is published before enabling `NEXT_PUBLIC_SPONSORSHIPS_ENABLED=true`, as both `/empresas` and `SponsoredSlot` link to it.
