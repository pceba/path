# Briefs C1-C2: v8 Phase C (two parallel sessions)

Plan: `docs/design/v8-plan.md`, section 1 (H1, H2, H3, G6) and **"Phase A choices"** (Pablo's
picks; follow them exactly). Phase B is merged on `main`: the site is light only, the header has
Registrarse / Iniciar sesión / Empezar, the AI industry is "Inteligencia artificial". Read
`AGENTS.md`, `PROGRESS.md`, that plan, `src/components/ui/README.md` and
`src/components/home/README.md` first. Next.js 16 differs from your training data: read
`node_modules/next/dist/docs/` before touching Next APIs (OG images, icons, manifest).

Common rules:

- Your own worktree from local `main`; `npm ci` first. **No push**, no new npm dependencies,
  commit after each step. UI copy in Spanish, no em dashes and no middle dots in UI text; code,
  comments, commits and docs in English. Palette C is final: tokens only, no new colours (the
  logo hex values below are the only literals allowed, inside the SVGs).
- 375 px without horizontal scroll, AA contrast, keyboard complete; every motion is off under
  `prefers-reduced-motion`.
- **Delete what your change makes unused** (components, CSS, icons, specs, screenshots) in the
  same branch.
- Edit only your owned files; anything else goes in the handover as a request.
- Own server: C1 `next start -p 4930`, C2 `-p 4940` (add 1 if held), with `BASE_URL`. Never kill
  other servers.
- Checks, in the background with a fresh log:
  `npm run typecheck && npm run lint && npm run format:check && npm test && npm run build && node scripts/bundle-budget.mjs && npx playwright test`.
  Do not regenerate visual baselines (the orchestrator does it after merging both).
- Handover `docs/handover/v8_<c1|c2>.md` (20 lines max) with light screenshots at 375 and 1280 in
  `docs/screenshots/v8-<c1|c2>/`.

## C1 Hero: headline, rotating word, entry list (effort high)

Owned: `src/components/home/Hero.tsx`, `HeroHeadline.tsx`, `hero.module.css`,
`e2e/home-v7-hero.spec.ts`, the hero rows in `src/components/home/README.md`, and any icon or CSS
only the old tiles used (delete it). Not yours: `HomeBackdrop*`, `backdrop.module.css`, header,
tokens.

1. **H1 copy.** h1 **"Path te ayuda a construir tu carrera en"** + rotating industry. Lead:
   **"Descubre las industrias más ambiciosas en España y prepárate para triunfar en ellas. Path te
   ofrece todo lo que necesitas para conseguir una oferta."** Accessible name = the full sentence
   with the first industry; the rotation stays `aria-hidden`. Keep the current layout (left
   aligned on the wide container, blocks on the right, stacked under the lead below 64 rem).
2. **H2 rotating word: letter cascade.** The word sits on its own line under the h1 text, **larger
   than the h1 line** (about 1.5x, fluid, never overflowing at 375 px: "inteligencia artificial"
   may wrap or scale down), **upright** (no italic), Newsreader 500, colour `--color-accent`
   (the current teal). On change the old word fades up quickly, then the new word's letters rise
   one by one (about 30 ms stagger, slight spring easing, about 0.5 s each). Reserve the height so
   nothing below moves (CLS 0). First paint shows the first word with no animation (it is the
   LCP). Every 2.5 s, pauses on hover and focus within, static under reduced motion. Letters are
   spans inside the `aria-hidden` rotator; keep the DOM small (only the current and outgoing
   word).
3. **H3 entry blocks: index list.** Replace the four tiles with four full-width rows (same
   destinations and the current one-line texts: Industrias, Mi encaje, Procesos de selección,
   Eventos cerca de mí): large display title (Newsreader), the line under it, an arrow on the
   right, hairline rules (`--color-rule`) between rows and above/below the list. **No icons, no
   2x2 grid, no colour change on hover.** Hover and `:focus-visible`: the row lifts about 3 px,
   the title nudges right about 6 px and the arrow slides about 8 px, spring easing
   (`cubic-bezier(.34, 1.56, .64, 1)` or the closest motion token). Static under reduced motion,
   visible focus ring, 44 px minimum target. Works stacked at 375 px.
4. Update `e2e/home-v7-hero.spec.ts` (h1 name, lead, four links, no tiles, reduced motion, axe)
   and any other spec that asserts the old h1 "Quiero centrar mi carrera en" (list them in the
   handover if outside your files; `git grep -n "Quiero centrar"`).

## C2 Logo: compass rose (effort high)

Owned: `src/components/ui/PathSymbol.tsx`, `Wordmark.tsx`, `wordmark.module.css`,
`src/app/icon.svg`, `public/icon-maskable.svg`, `src/app/manifest.ts`, the logo parts of
`src/components/ui/Footer.tsx` and `Header.tsx` (only the mark, nothing else),
`src/components/ui/og-template.tsx`, every `opengraph-image.tsx` / `og-light.tsx` under
`src/app/(public)/` (only where they draw the mark), the logo rows of `src/components/ui/README.md`,
`src/app/(public)/dev/ui/page.tsx` (mark demo), `docs/naming.md` (identity section).

1. **Symbol.** Reproduce `docs/design/v8-logo-compass.svg` exactly (48 grid, four faceted arms,
   stone facets `#bfc6bb` / `#78837b`, north `#0f5f5a` / `#0a4541`, four short diagonal rays
   `#bfc6bb`). No gradients, glow, filters or animation. Keep the `variant` API only if something
   still needs a second version; on the `.inverse` ink panel and on teal surfaces use stone facets
   `#f6f7f3` / `#d3d9cf` and a sage north `#c9d27e` / `#a9b45a` (an `inverse` variant).
2. **Wordmark.** Symbol at about 1.1x the cap height, then **"Path"** (capital P, from
   `SITE.name`) in **Newsreader 500**, letter-spacing -0.012em, `--color-text`. Optically align the
   rose's centre with the x-height middle. Sizes md and lg as today.
3. **Favicon and manifest.** `icon.svg`: the rose on a stone `#eceee8` rounded tile (rx 10 on 48,
   rose scaled to about 83 % and centred); `icon-maskable.svg`: same with the safe zone (rose
   within the central 80 %). Check it reads at 16 px (thicken the rays or drop them at 16 px only
   if they turn to mush, and say so). Manifest colours stay `#eceee8`.
4. **OG images.** Swap the old mark for the new lockup in `og-template.tsx` and every OG route;
   check one render per route type (home, industry, a tool) at 1200x630 and put them in your
   screenshots folder.
5. Delete the old step symbol, its gradients and any CSS only it used. Update specs that assert
   the old mark or the lowercase "path" name.
