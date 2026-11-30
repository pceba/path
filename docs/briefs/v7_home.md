# Briefs H1-H2: home v7 (Phase 2, two parallel sessions)

Plan: `docs/design/home-v7-plan.md` (Phase 2 order and the decisions). The v7 foundation is on
main: palette C, Newsreader + Source Sans 3, `--page-wide`, textures in `src/styles/textures.css`,
the punctuation test (no em dashes, no middle dots). Read `AGENTS.md`, `PROGRESS.md`,
`docs/handover/v1-foundation.md`, `docs/design/tokens.md`, `src/components/ui/README.md` first.

Common rules: branch from local `main`, `npm ci` first, no push, **no new npm dependencies**,
commit after each step. UI copy in Spanish (tú, direct, no hype); code and docs in English.
Tokens only; compose U1 primitives; never restyle a primitive locally. Every animation stops under
`prefers-reduced-motion` and pauses on hover and focus. 375 px without zoom, AA in both themes,
keyboard complete. **Do not delete files**: list the components your work makes unused in the
handover (the orchestrator asks Pablo). `src/app/(public)/page.tsx` and `home.module.css` belong
to the orchestrator: build your sections as components and preview them on a dev page
`src/app/dev/home-v7/page.tsx` (H1 creates it, H2 adds below; dev pages 404 in production).
Own server: H1 port 4700, H2 4800 (add 10 if held), with `BASE_URL`. Checks: the full chain in
`docs/briefs/w6_f1_f4.md`, plus axe light and dark in your own spec. Handover
`docs/handover/<id>.md` (20 lines max) with screenshots at 375 and 1280, light and dark.

## H1 Hero, background and route (effort high)

Owned: `src/components/home/` (new: `Hero*`, `Route*`, CSS), `src/app/dev/home-v7/`,
`e2e/home-v7-hero.spec.ts` (new). Read `content/catalog.ts` (industry names), `src/styles/textures.css`.

- **Hero**, left aligned to the page edge on the wide container. h1 "Quiero centrar mi carrera
  en" plus a rotating industry name in display italic and the accent colour (all six from the
  catalog). The h1's accessible name is the full sentence with the first industry; rotation is
  `aria-hidden` decoration, every 2.5 s, pauses on hover and focus, off under reduced motion.
  Below, a larger lead with the purpose of the app (draft 2-3 options in the handover, use the
  best). On the right, four entry tiles: Industrias (`/industrias`), Mi encaje (`/encaje`),
  Procesos de selección (`/preparacion`), Eventos cerca de mí (`/calendario`; the filter by city
  comes later). Each tile: icon, title, one line, arrow; weight from size, border and an ink fill
  on hover, no new colours. Stacks under the heading at 375 px.
- **Background**: the home uses more than a flat fill: paper grain plus the route line motif
  behind the hero, and a soft tonal band between sections. Inline SVG and CSS only.
- **Route section** "De tu primer paso a tu primera candidatura": a drawn route with six stops
  (Explora industrias, Prepárate, Eventos y networking, Encaja tu perfil, Aplica y sigue tus
  candidaturas, Entrevistas), each with one sentence and a link to the real page. The line draws
  as it scrolls into view (`animation-timeline: view()` where supported, static elsewhere);
  vertical at 375 px.

## H2 Logos, industries and tools (effort high)

Owned: `src/components/marketing/LogoWall.tsx` + CSS (rewrite), `public/logos/` (new),
`config/logos.yaml` (new), `src/components/marketing/IndustryCard.tsx` + CSS,
`src/components/home/industries/` and `src/components/home/tools/` (new), `public/photos/`
(new), `docs/credits.md` (new), `e2e/home-v7-sections.spec.ts` (new).

- **Logos in motion**: the firms the guides analyse (`content/industrias/*/empresas.mdx`). Each
  SVG from the firm's own press, brand or media page (record the URL and date in
  `config/logos.yaml`; skip a firm with no official source and list it). Rendered in one ink
  colour via CSS mask, two slow rows in opposite directions, duplicated track for a seamless
  loop, `aria-hidden` on the duplicate, each logo links to its firm section in the guide.
- **Industries**: an editorial layout: one large featured live guide plus the rest in a grid,
  with real photos (Unsplash or Pexels licence, Spain first where possible, no AI images, no
  posed handshakes), served by `next/image` from `public/photos/` (resized, under 150 kB each),
  credited in `docs/credits.md`. Each card: who hires and when, in plain words, from the guide.
  Guides without a photo keep their cover art.
- **Tools** "Todo lo que necesitas para entrar": a list of tools on the left and a real
  screenshot of the selected one on the right (tabs pattern with arrow keys; stacked at 375 px).
  Take the screenshots from the running app with the fictional fixtures, both themes.
