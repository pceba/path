# Handover H2: logos, industries, tools (home v7, 2026-11-30, Claude Opus 5.5)

- **Logo wall** (`marketing/LogoWall.tsx` rewritten, `logos.ts`, `config/logos.yaml`, `public/logos/`): 16 official SVGs from each firm's press, media or newsroom page (URL, asset, date in the YAML), one ink colour via CSS mask, two rows in opposite directions (about 5 s per logo), duplicate track `aria-hidden` with `tabindex=-1`. Pauses on hover; "Detener el movimiento" checkbox (CSS `:has`, no JS); static wrapped rows under reduced motion and while a logo has `:focus-visible`. Links go to `/industrias/<slug>/empresas` (no per-firm anchors exist yet).
- **Skipped (no official SVG we could open):** McKinsey (icon font), BCG (press page 404, no file), Accenture (only the ">" mark), BBVA (icon font), Cuatrecasas and Clifford Chance (PNG only), Garrigues (blocks automated access).
- **Industries** (`home/industries/`): featured Consultoría (photo, who hires, when, three start pages), Banca and Big Law as photo cards, the three guides in preparation as a row with cover art. Who/when restate sourced lines of the guides (`notes.ts` names the files). Photos: Unsplash License, authors in `docs/credits.md`, 64 to 142 kB, `next/image` static imports. `IndustryCard` gains optional `details`/`sizes`; `/industrias` unchanged.
- **Tools** (`home/tools/`): six tools as vertical WAI-ARIA tabs (arrows, Home, End), screenshot per theme from `public/photos/tools/`, caption says when data is fictional. Retake with `capture-screens.mjs` (header has the commands: mock PostgREST plus `next start` with `E2E_POSTGREST_URL`).
- **Preview**: `/dev/home-v7` (created here; H1 adds hero and route above, see the comments). Screenshots: `docs/screenshots/v7-h2/home-v7-h2-{375,1280}-{light,dark}.jpg`.
- **Checks**: typecheck, lint, format, 422 unit tests (new `logos.test.ts`), build, budget max 185.5 kB green. `e2e/home-v7-sections.spec.ts` 18/18 (axe light and dark, moving and stopped). Full Playwright (`BASE_URL` 4800, `DEV_URL` 4810): 771 passed, 227 skipped, 2 failed (item 1 below, both projects).
- **Files outside owned**: `src/app/dev/home-v7/page.tsx` (H1's folder, created because it did not exist), `docs/screenshots/v7-h2/`, `docs/handover/h2-sections.md`.

## For the orchestrator

1. `e2e/home-product.spec.ts` asserts the old typographic wall (region "Empresas que analiza la guía", 20 items, no images): it fails until you update it with the home rebuild.
2. Unused once the home is rebuilt: `ToolsBento.tsx`, `bento.module.css` (and `IndustryCard`'s old home use). Ask Pablo before deleting.
3. Requests: per-firm anchors in `content/industrias/*/empresas.mdx` so logos can deep-link; real photos for the three guides in preparation when they go live.
4. Undone: Spain-first photos only for Banca (AZCA); Consultoría and Big Law photos are not Spanish places. Visual baselines not regenerated.
