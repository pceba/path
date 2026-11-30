# v8 plan: home polish, light only, new logo (for a fresh orchestrator)

Written 2026-11-30 by orchestrator 2 (Claude Opus 5.5) from Pablo's review of the live v7 home.
This file is the full brief for **orchestrator 3**. It assumes no memory of earlier chats.

## 0. Start here

1. Read, in this order: `AGENTS.md`, `PROGRESS.md`, `docs/ORCHESTRATOR_PROMPT.md` (your role and
   process), this file, `docs/design/home-v7-plan.md` (what v7 was and Phase 3), and
   `src/components/home/README.md`.
2. `git status --short`, `git log --oneline -5`. Main was `71a225a` (+ the commit that added this
   plan) when this was written, deployed and live at https://pathcareers.app (noindex).
3. Open with a 2-line status to Pablo in Spanish, then start **Phase A** below.

### Who and how

- Pablo is the owner, learning to be an AI/FDE engineer. Reply in **Spanish**, short, explain the
  _why_ of non-obvious choices. Code, comments, commits, docs in English.
- You orchestrate: plan, write briefs, launch sessions (`start_session`), review, merge
  (`git merge --no-ff`), run the full chain, push to `main` (Vercel deploys it), live-smoke.
  You have full autonomy for that. Ask Pablo only about: new dependencies, destructive DB
  migrations, publishing outside GitHub/Vercel, and **design choices he asked to see first**.
- **Deleting files: approved in general.** Pablo said (2026-11-30): "Todas las cosas que quitemos
  y ya no usemos quiero que las borremos directamente. Prefiero ir borrando poco a poco y tener
  que crear de nuevo si fuera necesario a ir acumulando basura." So every session deletes the
  components, CSS, specs, screenshots and assets its change makes unused, in the same branch.
  This overrides the "do not delete files" line in older briefs.
- Start sessions only on Pablo's words in chat ("Lánzalas", "adelante"...). Max 5 at once. On
  automated turns the app refuses starts: propose instead.
- Hard rules from `AGENTS.md` still hold: €0 running cost, BYOK, no scraping, no tracking, 16+,
  GDPR EU, no secrets, every content claim sourced, 375 px, keyboard, AA contrast, tokens only.
- **No em dashes (—) and no middle dots (·) in UI text** (`src/lib/design/punctuation.test.ts`
  enforces it). No mono fonts in the UI. Type: Newsreader (display) + Source Sans 3. **Palette C
  "Piedra y salvia" is final: do not change colours.**

### Checks and gotchas (learned the hard way)

- Full chain (run in the background, fresh log in the scratchpad):
  `npm run typecheck && npm run lint && npm run format:check && npm test && npm run build && node scripts/bundle-budget.mjs && npx playwright test`.
  Last green: 771/771 Playwright, 418 unit.
- Visual baselines: `VISUAL=1 npx playwright test e2e/visual.spec.ts --update-snapshots` (win32).
- Live smoke after deploy: `LIVE_URL=https://pathcareers.app npx playwright test e2e/live.spec.ts`
  (35 tests). Deploy status: `gh api repos/pceba/path/commits/<sha>/status`.
- Screenshots: `THEMES=light node e2e/capture-screenshots.mjs <dir> <baseURL> home,...` (after
  Phase B there is only light). Full-page captures leave lazy images grey: artifact, not a bug.
- Next.js 16 has breaking changes: read `node_modules/next/dist/docs/` before Next APIs.
  Middleware is `src/proxy.ts`. Security headers come from `next.config.mjs`; the catch-all
  `source` uses `.*` on purpose so `/` gets them (`e2e/security.spec.ts` checks).
- `curl` is blocked by a hook in Bash; use the preview tools or `ctx_execute`.
- Sessions in the shared checkout: never stash, reset or switch branches there. Each session uses
  its own worktree and its own `next start` port (`BASE_URL`); stale servers may hold 3200, 4200,
  4400, 4500, 4510, 4650, 4700, 4800.
- Known flakes fixed in v7: Toast swallowing clicks (`Toast.tsx` settle logic), tracker focus
  after delete, logo checkbox under the mobile bottom bar (that checkbox goes away now anyway).

## 1. What Pablo asked for (2026-11-30), as decisions

Global:

| #   | Decision                                                                                                                                                                                               | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1  | **New photos** for 5 industries, given by Pablo, in `docs/design/v8-inputs/photos/`                                                                                                                    | `banca-de-inversion.webp` (Canary Wharf towers), `consultoria.webp` (laptop meeting), `data-science.webp` (blue particle wave), `inteligencia-artificial.webp` (black node network on grey), `private-equity.webp` (newspapers, "World Business"). **Big Law keeps** `public/photos/big-law.jpg`. Source links and licence unknown: ask Pablo for the Unsplash/Pexels links before deploy and record them in `docs/credits.md` (replace the old rows). Resize to max 1600 px wide, under 150 kB, serve from `public/photos/<slug>.(webp                                                                                                                                                                         | jpg)`; delete the old `consultoria.jpg`and`banca-de-inversion.jpg`and the`v8-inputs` copies once in place. |
| G2  | **Rename the AI industry** from "Roles de IA" to AI in general                                                                                                                                         | Pablo: "toda la parte de IA la renombremos a IA en general". Proposed title **"Inteligencia artificial"** (short label "IA"); confirm in Phase A. Keep slug `inteligencia-artificial`. Change the title, descriptions and every copy that frames it as "roles" (`content/catalog.ts`, `src/lib/alerts/industries.ts`, `src/lib/compare/data.ts`, `src/lib/quiz/questions.ts`, `src/lib/postings/types.ts`, `src/components/art/cover.ts`, tests that assert the label).                                                                                                                                                                                                                                         |
| G3  | **No pause/stop controls**                                                                                                                                                                             | Remove the hero "Pausar el titular" button (`HeroHeadline.tsx`) and the logo wall "Detener el movimiento" checkbox (`LogoWall.tsx`). Keep: motion off under `prefers-reduced-motion`, pause on hover and on focus within. Accessibility note to keep in the commit: WCAG 2.2.2 wants a pause mechanism for motion over 5 s; Pablo chose hover/focus pause plus reduced motion instead. Record it in `docs/decisions.md`.                                                                                                                                                                                                                                                                                        |
| G4  | **Remove dark mode entirely**                                                                                                                                                                          | Light only. Delete `ThemeToggle.tsx` and its uses (`Header.tsx` lines ~300 and ~370, `ui/index.ts`), the theme bootstrap script and `data-theme` handling in `src/app/layout.tsx`, set `color-scheme: light`. Collapse the 30 `light-dark(a, b)` pairs in `src/styles/tokens.css` to the light value, same for `textures.css` and any module CSS with dark values or `prefers-color-scheme: dark`. Drop dark pairs from `contrast.test.ts`, dark runs from axe specs, dark visual baselines, dark screenshots (`docs/screenshots/**/*-dark*`, `public/photos/tools/*dark*`), `THEMES` dark handling in capture scripts, `themeColor` dark entry, manifest. Grep for `dark` afterwards; zero hits outside prose. |
| G5  | **Header buttons**: replace "Entrar" + "Probar Encaje" with three: **Registrarse** (`/entrar?modo=crear`), **Iniciar sesión** (`/entrar`), **Empezar** (`/encaje` for now; Pablo will define it later) | Desktop header and the mobile sheet (`Header.tsx` ~305 and ~365, sheet ~85). "Empezar" is the primary (ink) button; the other two are quiet. Add `ROUTES.signUp` in `site-data.ts`. Mind 375 px: the bar must not overflow (sheet keeps all three). Update specs that click "Probar Encaje" in the header. Other "Probar Encaje" links (route stop, CTA band, onboarding) stay.                                                                                                                                                                                                                                                                                                                                 |
| G6  | **New logo** fitting palette C and the elegant direction                                                                                                                                               | Options first (Phase A). Files: `src/components/ui/Wordmark.tsx`, `src/app/icon.svg`, `public/icon-maskable.svg`, `src/components/ui/og-template.tsx`, `src/app/manifest.ts`, Footer.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

Home, top to bottom:

| #   | Section                                                                           | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| H1  | Hero headline                                                                     | Keep the layout ("diseño perfecto"). New h1: **"Path te ayuda a construir tu carrera en"** + rotating industry. New subtitle: **"Descubre las industrias más ambiciosas en España y prepárate para triunfar en ellas. Path te ofrece todo lo que necesitas para conseguir una oferta."** Accessible name = full sentence with the first industry; rotation stays `aria-hidden`.                                                                                                      |
| H2  | Rotating word                                                                     | Pablo dislikes the teal italic. Wants it **upright, visually surprising yet professional**, giving a first impression of a quality tool. **Options first (Phase A).** Palette unchanged.                                                                                                                                                                                                                                                                                             |
| H3  | Four entry blocks (right of the hero)                                             | Pablo dislikes them. **No emoji/icons, no 2x2 grid, hover = a physical animation (movement, lift, spring), not a colour change.** Same four destinations: Industrias, Mi encaje, Procesos de selección, Eventos cerca de mí. **Options first (Phase A).**                                                                                                                                                                                                                            |
| H4  | Background route lines                                                            | Add **4 or 5 more dashed lines** like the current one behind the hero. Each ends in a **black dot with a subtle glow/shine animation** instead of the sage dot (glow off under reduced motion). Lives in `HomeBackdrop.tsx` / `backdrop.module.css`.                                                                                                                                                                                                                                 |
| H5  | Logo wall                                                                         | **No links** on logos (future per-company pages will be wired later); remove anchors and the deep-link code. **Four rows**: 1 left, 2 right, 3 left, 4 right. 16 logos, so spread them so no row looks sparse (each row can carry a different rotation of all 16). Remove the checkbox (G3).                                                                                                                                                                                         |
| H6  | Route section                                                                     | Rename heading to **"Desde el primer paso hasta la oferta"**. Nothing else.                                                                                                                                                                                                                                                                                                                                                                                                          |
| H7  | Industries section                                                                | Heading **"Una guía detallada por cada industria"**. **All six cards equal weight** (no featured card, no separate "en preparación" row): same size, all with photos (G1 + Big Law). Short text: keep the current mini description plus one short extra line; **drop "who hires and when"** (`industries/notes.ts` loses that field). Preparing guides still say "en preparación" discreetly (a small label), same card otherwise. Grid 3x2 desktop, 2 cols tablet, 1 col at 375 px. |
| H8  | Tools section ("Todo lo que necesitas para entrar"), CTA "Tu primer paso", footer | **Unchanged** ("El resto está perfecto"), except light-only screenshots after G4.                                                                                                                                                                                                                                                                                                                                                                                                    |

## 2. Phases

### Phase A: options for Pablo (you, alone, no sessions, no code on main)

Show each set as visual mockups in chat (`show_widget`, palette C hex values, Newsreader/Source
Sans 3 via Google Fonts in the widget), with a one-line trade-off each, and a recommendation.
Ask Pablo to pick per set. Animate where the idea is motion (hover, rotation).

1. **Rotating word (H2)**, 3-4 options, all upright, palette C. Starting ideas:
   - _Slot roll_: the word rolls vertically like an odometer inside a fixed-height mask, ink
     colour, a teal underline that redraws under each new word.
   - _Highlight block_: the word sits on a sage (`--color-support`) marker that resizes its width
     smoothly to the next word (FLIP), text ink; reads like an editor's highlight.
   - _Split-flap / letter cascade_: letters flip or rise one by one with a short stagger; crisp,
     "departure board" feel, still serif.
   - _Wipe reveal_: a solid teal bar sweeps across, covering the old word and revealing the new.
2. **Entry blocks (H3)**, 3-4 options, no icons, no 2x2, physical hover. Starting ideas:
   - _Index list_: four full-width rows with large display titles and hairlines; hover lifts the
     row, slides the arrow and nudges the title (spring easing).
   - _Fanned deck_: four overlapping cards fanned like a hand; hover pulls one up and out.
   - _Accordion columns_: four tall slim panels in a row; hover widens one (flex-grow) and
     reveals its line.
   - _Tilt cards in one column/row_: 3D tilt following the pointer with a soft shadow shift.
     All must stack cleanly at 375 px, be keyboard complete (focus = same motion), and go static
     under reduced motion.
3. **Logo (G6)**, 3 options as SVG: e.g. a refined Newsreader wordmark "Path" with a custom
   ligature; a monogram P drawn as a dashed route ending in the black dot (ties to H4); a
   wordmark plus that dot as the period. Show it in the header, as favicon (32 px) and on the
   OG card.
4. **Confirm G2 title** ("Inteligencia artificial" vs "IA") and ask for the **photo source
   links** (G1).

Record his picks in a short "Phase A choices" section appended to this file, commit it.

### Phase B: sessions that need no choice (can start while Pablo decides, on his go-ahead)

Two sessions in parallel, each in its own worktree, briefs written by you into
`docs/briefs/v8_<id>.md` from the tables above (quote the exact copy):

- **B1 Global: light only, header buttons, AI rename, no hero pause** (G2, G3 hero part, G4, G5).
  Owns: `src/styles/*`, `src/app/layout.tsx`, `src/app/manifest.ts`, `src/components/ui/`
  (Header, ThemeToggle, index, site-data, BottomBar), `HeroHeadline.tsx` (only the pause button
  removal), `content/catalog.ts` and the `src/lib/*` files of G2, `contrast.test.ts`, specs and
  baselines touched by these. Regenerates all visual baselines at the end.
- **B2 Home sections: logos, route title, industries, background lines** (G1, G3 logo part, H4,
  H5, H6, H7). Owns: `src/components/marketing/LogoWall.tsx` + CSS + `logos.ts`,
  `config/logos.yaml` (drop deep-link fields), `src/components/home/RouteSection.tsx`,
  `src/components/home/industries/*`, `HomeBackdrop.tsx` + `backdrop.module.css`,
  `public/photos/`, `docs/credits.md`, `e2e/home-v7-sections.spec.ts`,
  `e2e/home-product.spec.ts` (wall and industries parts). Must **not** edit `tokens.css` or
  `textures.css` (B1 owns them): if the new dot needs a colour, use `--color-ink`.

Merge order: B1 first (it touches tokens and many specs), then B2 rebased mentally on it (resolve
conflicts yourself), full chain, deploy, live smoke.

### Phase C: chosen designs (after Phase A answers)

- **C1 Hero** (H1, H2, H3): new h1 and subtitle, the chosen rotating word, the chosen entry
  blocks. Owns `src/components/home/Hero*.tsx`, `hero.module.css`, `e2e/home-v7-hero.spec.ts`.
  Deletes whatever the old tiles used (icons, CSS).
- **C2 Logo** (G6): owns the logo files listed in G6, plus OG image snapshots.
  C1 and C2 can run in parallel.

### Phase D: close the loop (you)

Full chain, regenerate baselines, deploy, live smoke 35/35, light screenshots at 1280 and 375 in
`docs/screenshots/v8-home/` (delete `v7-home/`), send them to Pablo, update `PROGRESS.md` and the
home README (`src/components/home/README.md` still describes "Quiero centrar..." and "Pausar").

### After v8

Back to `docs/design/home-v7-plan.md` **Phase 3** (roll the new look out page by page: header
and footer, industry guide pages, tools on the wide layout), then the **navigation, sections and
connections** pass Pablo announced. Wave 6 F5-F9 stays parked (`docs/briefs/w6_f5_f9.md`).

## Phase A choices (2026-11-30, orchestrator 3)

- **H2 rotating word**: option "letter cascade", **larger than the h1 line, upright, in the
  current teal** (`--color-accent`), Newsreader 500, on its own line under "Path te ayuda a
  construir tu carrera en". Letters rise one by one (about 30 ms stagger, slight spring), the old
  word fades up. Round 1 options (slot roll, sage highlight, wipe) were rejected.
- **H3 entry blocks**: option A "index list": four full-width rows, large display titles, hairline
  rules, the one line under each title, an arrow at the right; hover and focus-visible lift the
  row about 3 px, nudge the title right and slide the arrow (spring easing); static under reduced
  motion.
- **G2**: "Inteligencia artificial" (short label "IA").
- **G6 logo**: **compass rose** ("orientación": Path gives you north), colourway "stone arms,
  teal north". Master SVG: `docs/design/v8-logo-compass.svg` (48 grid, four faceted arms, light
  facet `#bfc6bb` / dark facet `#78837b`, north arm `#0f5f5a` / `#0a4541`, four short diagonal
  rays `#bfc6bb` 1.4 stroke). Lockup: symbol at about 1.1x the cap size, then **"Path" in
  Newsreader 500**, letter-spacing -0.012em, ink. Favicon: the rose on a stone `#eceee8` tile
  (rx 10, rose scaled to about 83 %); no animation, no glow. On the dark panel or teal surfaces use
  stone facets `#f6f7f3` / `#d3d9cf` and a sage north `#c9d27e` / `#a9b45a`. Rejected on the way (seven rounds): P monograms, dashed-t wordmark, step symbol
  variants, hill and path illustrations, dots and arcs, sage leaf, contour lines, arch.
- Photo source links (G1): asked, pending.

## 3. Open threads carried over (not part of v8 unless Pablo asks)

- "Eventos cerca de mí" opens `/calendario` without a city filter.
- 7 firms have no official logo SVG: McKinsey, BCG, Accenture, BBVA, Cuatrecasas, Clifford
  Chance, Garrigues.
- Small leftovers listed in `PROGRESS.md` (week icon, LHCI warn, `big-law/proceso.mdx:5`...).
- Pablo's own queue in `PROGRESS.md` (ALERTS_LIVE, Supabase templates, www→apex, Adzuna keys,
  `.claude/worktrees` cleanup).
