# Home v7 and visual foundation: plan

Status: approved 2026-11-30. Pablo chose palette **C Piedra y salvia** and type pair **2 Newsreader +
Source Sans 3**; Phase 1 brief in `docs/briefs/v7_foundation.md`. Wave 6 second half (F5-F9) is parked until this lands. Navigation and section structure
come after this plan, in a separate pass.

## Why

Pablo's review of the live home: the purpose of the app does not come across, the layout reads
as generic AI output (centred hero, mono eyebrows, numbered chapters, flat grey background,
bento), sections repeat each other, and tool pages leave too much empty space at the sides.

## Phase 0: decisions (Pablo)

1. Palette: A Papel y tinta, B Tarde en Madrid, C Piedra y salvia, D Cobalto cálido.
2. Type pair: 1 Instrument Serif + Sans, 2 Newsreader + Source Sans 3, 3 Bricolage Grotesque,
   4 Schibsted Grotesk. All are on Google Fonts through `next/font` (self-hosted, no new
   dependency, no third-party request).
3. Defaults the orchestrator takes unless Pablo objects:
   - Company logos come from each firm's official press or brand page, are stored as SVG in
     `public/logos/` with the source URL in `config/logos.yaml`, and are shown in one ink colour.
   - Photos come from Unsplash or Pexels (free licences, credited in `docs/credits.md`). No AI
     images. Spain-first where possible: AZCA, Diagonal Mar, real offices and campuses.
   - "Eventos cerca de mí" opens `/calendario` filtered by city until an events feature exists.
     The events feature itself is a curated, sourced YAML of fairs and firm events, briefed later.
   - The "Lo siguiente" card leaves the home. It stays on `/cuenta` and `/semana`.

## Phase 1: foundation (one session, alone, before anything else)

Owned: `src/styles/tokens.css`, `src/styles/globals.css`, `src/app/layout.tsx`,
`docs/design/tokens.md`, `src/lib/design/contrast.test.ts`, a new `src/lib/design/punctuation.test.ts`.

- New palette in both themes (light default), AA tested by the existing contrast test. One ink,
  one accent, one warm support colour for highlights; no blue-violet gradients.
- New type pair. Remove Geist Mono from the UI entirely: eyebrows, counters and chapter numbers
  use the text face with tabular lining figures. `--font-mono` stays only for code blocks.
- Layout widths: `--page-max` stays for reading pages; add `--page-wide` (about 90rem) for tools
  and listings, so `/candidaturas`, `/encaje`, `/ofertas`, `/practica` and `/calendario` use the
  screen. Fluid side gutters instead of a fixed box.
- Punctuation guard: a unit test fails on an em dash or a middle dot (`·`) in UI strings in
  `src/` and in `content/`. The page title template changes from `%s · Path` to `%s | Path`.
- Background system: a paper grain (inline SVG noise, very low opacity) and a faint route line
  motif (inline SVG), as tokens and utility classes, so pages opt in. No image downloads.

## Phase 2: home rebuild (two parallel sessions after Phase 1)

New order, top to bottom:

1. **Hero**, left aligned on the page edge. Line one rotates: "Quiero centrar mi carrera en
   [consultoría, banca de inversión, derecho de negocios, private equity, data science,
   inteligencia artificial]" (accessible: the full sentence is in the DOM, rotation pauses on
   hover and focus and stops under reduced motion). Below, a larger subtitle with the purpose of
   the app. On the right, four entry tiles with icon, title, one line and arrow: Industrias, Mi
   encaje, Procesos de selección, Eventos cerca de mí. Weight comes from size, border and ink
   fill on hover, never from new colours. The Encaje window preview and the "Lo siguiente" card
   go away.
2. **Company logos in motion**: two slow marquee rows in opposite directions, monochrome,
   pause on hover and focus, static under reduced motion, each logo links to the firm's page in
   the guide.
3. **"De tu primer paso a tu primera candidatura"**: the four-tab tour becomes a drawn route
   with stops: Explora industrias, Prepárate (guías y casos), Eventos y networking, Encaja tu
   perfil, Aplica y sigue tus candidaturas, Entrevistas. The line draws on scroll; each stop has
   a short sentence and a link. TryFit ("Prueba Encaje aquí") is removed.
4. **Industries**: editorial layout with photos (one large featured guide plus a grid), each card
   with who hires and when, in plain words. Covers stay as fallback for guides without a photo.
5. **"Todo lo que necesitas para entrar"**: the bento becomes a list of tools on the left with a
   real screenshot of the selected one on the right (stacked on mobile).
6. **Removed**: the stats strip (6 industrias, 3 guías publicadas...) and "Hecho para ti, no
   para venderte nada" (its three principles move to one footer line).
7. **"Tu primer paso"** CTA band stays, restyled to the new system.

Session split: H1 owns the hero, background and route section; H2 owns logos, industries and
tools. The orchestrator owns `src/app/(public)/page.tsx` and `home.module.css` and wires both.

## Phase 3: roll-out, page by page

Header and footer, industry guide pages, then the tools (`/encaje`, `/candidaturas`, `/ofertas`,
`/practica`, `/calendario`, `/semana`, `/cv`) on the wide layout. Visual baselines
(`VISUAL=1`) and `docs/screenshots/v7/` are regenerated after each step.

## Ideas to add (orchestrator)

- One signature element across the site: the route line, reused as section dividers, the
  reading progress bar on guides and the empty-state art.
- Real UI screenshots instead of fake demos everywhere on marketing surfaces.
- Numbers in copy only with a one-line source; no counters for decoration.
- A short "Quién hay detrás" footer note with the GitHub link, instead of trust badges.
