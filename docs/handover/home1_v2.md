# home1 V2: firm logos and the route section

Branch `claude/home1-v2-logos-route-7895c8`. Screenshots at 1280, before and after (and 375, reduced motion): `docs/screenshots/home1/v2-*.png`.

- **Wall:** 38 firms (was 16), every industry: consulting 7, investment banking 7, big law 7, private equity 5 (Apollo, EQT, Cinven, Ardian, Advent), AI 6, data science 3, entrepreneurship 3 (AI labs like OpenAI sit next to employers: drop an entry and its SVG if Pablo prefers). `config/logos.yaml` has `industry` per firm and the source page, asset and date of each new one.
- **No repeats:** `splitRows` (logos.ts) deals each industry across four rows, so a firm is in one row only and every row mixes industries (9 or 10 each). Rows are no longer aria-hidden (each firm is read once). Reduced motion now shows all four rows, wrapped.
- **Gap:** wall to heading 200 px to 125 px at 1280 (70 px at 375): the route section pulls up by 0.75 of `--space-section` (route.module.css). It cancels most of the band's padding.
- **Route:** five steps in the brief's order, one line and one link each (`ROUTES.industries`, `prep`, `events`, `tracker`, `account`; the last one is my call: the account keeps candidaturas and alerts). Wave redrawn for five columns; lead says «Cinco paradas».
- **Checks:** build, `npm run lint` (2 old warnings in scripts/ux), vitest 415 passed, `home-v7-sections.spec.ts` 24/24 on desktop and mobile-375 (BASE_URL 5420, DEV_URL dev server 5421), axe clean, `format:check`. Baselines untouched.
- **Skipped, no usable official SVG** (also listed in logos.yaml): ADL (embedded JPEG), KKR (only the "50 years" mark), Carlyle, Blackstone, CVC, Permira, Morgan Stanley, Roland Berger, Spotify, DeepMind, Meta, Telefónica, Y Combinator, Lanzadera, Wayra, Portobello, Nazca, MCH, plus the older list.

## Requests (files I do not own)

1. **Stale specs, will fail until fixed:** `e2e/home-v7-hero.spec.ts:219` («route has six stops»: expect 5; links «Ver las industrias» /industrias, «Abrir las guías» /preparacion, «Ver los eventos» /eventos, «Abrir Candidaturas» /candidaturas, «Ir a mi cuenta» /cuenta) and `e2e/home-product.spec.ts:32` (`toHaveCount(6)` to 5). Owner is V1 or the orchestrator.
2. `src/components/home/README.md` line 11: «six stops» to «five stops».
3. **Cleaner gap fix (optional):** in `home.module.css` `.band { margin-block-start }` to about `var(--space-4)`, then drop the `.section` margin at the end of route.module.css. `/dev/home-v7` has no band margin, so there the heading is tight (25 px); only the real home matters.
4. **Copy to decide (Pablo):** the wall heading «Empresas que analizan las guías» is now only true for the first 16 firms (the guides for private equity, data science, AI and entrepreneurship are outlines). Proposal: «Empresas de cada industria»; it needs the same edit in `e2e/home-product.spec.ts:27`.

