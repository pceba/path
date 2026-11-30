# Briefs B1-B2: v8 Phase B (two parallel sessions)

Plan: `docs/design/v8-plan.md` (section 1 has every decision; quote copy from there exactly). Read
`AGENTS.md`, `PROGRESS.md`, that plan, `src/components/ui/README.md` and
`src/components/home/README.md` first. Next.js 16 differs from your training data: read
`node_modules/next/dist/docs/` before touching Next APIs. Middleware is `src/proxy.ts`.

Common rules:

- Work in your own worktree, branched from local `main`; `npm ci` first. **No push**, no new npm
  dependencies, commit after each step. UI copy in Spanish (tú, direct, no hype), no em dashes
  and no middle dots in UI text; code, comments, commits and docs in English.
- Tokens only; never restyle a U1 primitive locally. 375 px without horizontal scroll, AA
  contrast, keyboard complete. Motion stops under `prefers-reduced-motion`.
- **Delete what your change makes unused** (components, CSS, specs, screenshots, assets) in the
  same branch. Pablo approved this in general.
- Edit only your owned files. Anything else you need goes in the handover as a request; the
  orchestrator wires it after merging.
- Own server: B1 `next start -p 4910`, B2 `-p 4920` (add 1 if held), with `BASE_URL` set to it.
  Never kill other servers.
- Checks before you finish, run in the background with a fresh log file:
  `npm run typecheck && npm run lint && npm run format:check && npm test && npm run build && node scripts/bundle-budget.mjs && npx playwright test`.
  All green, or list each failure with its cause in the handover.
- Handover `docs/handover/v8_<b1|b2>.md` (20 lines max): what changed, what you deleted, requests
  for the orchestrator, screenshots at 375 and 1280 (light) in `docs/screenshots/v8-<b1|b2>/`.

## B1 Global: light only, header buttons, AI rename, no hero pause (effort high)

Covers G2, G3 (hero part), G4, G5.

Owned: `src/styles/*`, `src/app/layout.tsx`, `src/app/manifest.ts`, `src/components/ui/`
(Header, ThemeToggle, index, site-data, BottomBar and any primitive with dark values),
`src/components/home/HeroHeadline.tsx` (pause removal only), `content/catalog.ts`,
`src/lib/alerts/industries.ts`, `src/lib/compare/data.ts`, `src/lib/quiz/questions.ts`,
`src/lib/postings/types.ts`, `src/components/art/cover.ts`, `src/lib/design/contrast.test.ts`,
`e2e/capture-screenshots.mjs`, `e2e/visual.spec.ts` + its baselines, every other spec or module
CSS file with dark handling **except** B2's files below. Not yours: `LogoWall*`, `logos.ts`,
`config/logos.yaml`, `RouteSection.tsx`, `src/components/home/industries/*`, `HomeBackdrop.tsx`,
`backdrop.module.css`, `public/photos/`, `docs/credits.md`, `e2e/home-v7-sections.spec.ts`,
`e2e/home-product.spec.ts`. If those need a dark-mode or label change, list it as a request.

1. **G4 Light only.** Delete `ThemeToggle.tsx` and its uses; remove the theme bootstrap script and
   `data-theme` handling in `layout.tsx`; `color-scheme: light`. Collapse every `light-dark(a, b)`
   in `tokens.css` and `textures.css` to `a`; drop `:root[data-theme="dark"]` and
   `prefers-color-scheme: dark` blocks in module CSS (keep the `--color-panel` scope: it is a dark
   _surface_ in light mode, not dark mode). Drop dark pairs from `contrast.test.ts`, dark runs from
   axe specs, dark visual baselines, `docs/screenshots/**/*-dark*`, `public/photos/tools/*dark*`
   (check `src/components/home/tools/` keeps working with the light shots), `THEMES` dark in
   capture scripts, the dark `themeColor`. Finish with `git grep -n -i "dark"`: zero hits outside
   prose and the panel surface; list the leftovers that sit in B2's files.
2. **G5 Header buttons.** Replace "Entrar" and "Probar Encaje" with three: **Registrarse**
   (`/entrar?modo=crear`, add `ROUTES.signUp` in `site-data.ts`; check `/entrar` reads `modo`),
   **Iniciar sesión** (`/entrar`), **Empezar** (`/encaje`, primary ink button; the other two are
   quiet). Desktop bar and the mobile sheet. The bar must not overflow at 375 px or at the
   breakpoint where the desktop bar appears (the sheet carries all three on small screens).
   Update specs that click the header "Probar Encaje". Other "Probar Encaje" links stay.
3. **G2 AI rename.** Industry title **"Inteligencia artificial"**, short label **"IA"**, slug stays
   `inteligencia-artificial`. Rewrite every copy that frames it as "roles de IA" in the owned
   files above (titles, descriptions, quiz, compare, alerts, postings, cover art) and the tests
   that assert the label. `git grep -n -i "roles de ia"` afterwards; list hits in files you do not
   own (content MDX included) as requests.
4. **G3 hero part.** Remove the "Pausar el titular" button from `HeroHeadline.tsx` and its CSS and
   spec assertions. Keep pause on hover and on focus within, and no motion under reduced motion.
   Add to `docs/decisions.md`: WCAG 2.2.2 asks for a pause control on motion over 5 s; Pablo chose
   hover/focus pause plus reduced motion instead (2026-11-30).
5. Regenerate **all** visual baselines at the end (light only):
   `VISUAL=1 npx playwright test e2e/visual.spec.ts --update-snapshots`.

## B2 Home sections: logos, route title, industries, background lines (effort high)

Covers G1, G3 (logo part), H4, H5, H6, H7.

Owned: `src/components/marketing/LogoWall.tsx` + CSS + `logos.ts`, `config/logos.yaml`,
`public/logos/`, `src/components/home/RouteSection.tsx` + `route.module.css`,
`src/components/home/industries/*`, `src/components/home/HomeBackdrop.tsx` +
`backdrop.module.css`, `public/photos/`, `docs/credits.md`, `docs/design/v8-inputs/`,
`e2e/home-v7-sections.spec.ts`, `e2e/home-product.spec.ts`. **Do not edit** `src/styles/*`
(B1 owns tokens and textures; if the new dot needs a colour use `--color-ink` or
`--color-text`), `src/components/ui/*`, `content/catalog.ts`, `Hero.tsx`, `HeroHeadline.tsx`,
`hero.module.css`. Do not update visual baselines (B1 regenerates them; the orchestrator redoes
them after merging). Remove any dark-mode handling inside your owned files (G4 applies to them).

1. **G1 Photos.** Pablo's new photos are in `docs/design/v8-inputs/photos/`
   (`banca-de-inversion`, `consultoria`, `data-science`, `inteligencia-artificial`,
   `private-equity`, all `.webp`). Resize to max 1600 px wide, under 150 kB each (use a tool
   already in `node_modules`, for example `sharp` if `next` brought it; no new dependency), save
   as `public/photos/<slug>.webp`. Big Law keeps `public/photos/big-law.jpg`. Delete the old
   `consultoria.jpg`, `banca-de-inversion.jpg` and the `v8-inputs/photos` copies once in place.
   In `docs/credits.md` replace the old rows with one row per new photo whose source reads
   `PENDING: link from Pablo` (the orchestrator fills them before deploy).
2. **H5 + G3 Logo wall.** No links on logos: remove anchors, deep-link code and the deep-link
   fields in `config/logos.yaml` / `logos.ts`. **Four rows**: row 1 moves left, 2 right, 3 left,
   4 right. 16 logos: each row carries all 16 in a different rotation (offset order) so no row
   looks sparse; duplicate track for the seamless loop stays `aria-hidden`. Remove the "Detener
   el movimiento" checkbox. Keep: pause on hover and focus within, static under reduced motion.
3. **H6 Route.** Heading becomes **"Desde el primer paso hasta la oferta"**. Nothing else.
4. **H7 Industries.** Heading **"Una guía detallada por cada industria"**. **All six cards equal
   weight**: no featured card, no separate "en preparación" row; same size, all with photos. Text:
   the current mini description plus one short extra line; **drop "who hires and when"** (remove
   that field from `industries/notes.ts`). Guides still in preparation get a small, discreet "En
   preparación" label, card otherwise identical. Grid 3x2 desktop, 2 columns tablet, 1 column at
   375 px. Use the AI title "Inteligencia artificial" if your files hardcode it (B1 changes the
   catalog).
5. **H4 Background lines.** In `HomeBackdrop.tsx` / `backdrop.module.css`, add **4 or 5 more dashed
   lines** in the style of the current one behind the hero (wide and phone versions). Each line
   ends in a **black dot** (`--color-text`) with a subtle glow/shine animation (a soft halo that
   breathes, a few seconds per cycle, staggered between dots), replacing the sage dot. Glow off
   under reduced motion. Lines must not cross the headline text or hurt its contrast.
