# F2 Encaje 2.0 (wave 6)

Branch `claude/w6-f2-encaje-1c2249` (from local `main`), not pushed. Own server: port 4210 (4200 is
held by a stale p1-tracker server); fixture pair mock 4259 + `next start` 4250.

- **Skill gaps** ("3. Qué suele pedirse"): `config/skills.yaml` (3-5 skills per industry, each with
  `why`, a source page and a "where to start" link; names are lexicon names, aliases come from
  `config/lexicon.yaml`). A tiny `flow-yaml.ts` reader + `skills-build.ts` freeze it into
  `src/lib/match/skills-data.ts`; `skills.test.ts` fails if the file is stale, a name/link/source
  does not resolve, or copy says "te falta"/"imprescindible". Regenerate:
  `UPDATE_SKILLS=1 npx vitest run src/lib/match/skills.test.ts && npx prettier --write src/lib/match/skills-data.ts`.
- **Honesty**: only claims a published guide makes (consulting, banca, big law). AI, data science and
  private equity have no guide yet, so they are `provisional` ("Lista provisional" tag) and cite
  internal research notes without a link; replace when their guides ship.
- **Reasons**: `src/lib/match/reasons.ts` turns the Rust strings into title + "what matched, from
  which field". Pinned to `crates/cw-match/src/lib.rs` by a test. Nothing in Rust changed.
  "Sin coincidencias claras" is gone; one status line says how many of the first 20 match.
- **Profile versions**: `path.encaje.profiles.v1` (max 3, pure ops in `src/lib/match/profiles.ts`).
  The active profile stays in `carrera-web.profile.v1` (same shape). With no working profile saved
  a leftover book is ignored, so cleared data never comes back. Clearing deletes all slots.
- **CV picker**: `CvDrop` = label over a visually hidden input + drop target, keyboard-operable.
- Links resolve on the server (`resolveAllLinks()` in `page.tsx`) so the catalogue stays out of the
  client bundle. `Encaje` takes an optional `gapLinks` prop (dev page works without it: no links).
- Tests: unit (flow-yaml, skills sync, gaps, reasons, profiles), `e2e/encaje-v2.spec.ts` (picker,
  drag and drop, gaps, versions, axe on open states), `encaje.spec.ts` and `data-path.spec.ts`
  updated to the new copy (nothing weakened).
- **Not done / requests**: Rust `cw-match` untouched (reasons are parsed from text; a structured
  reason type would be sturdier). `EmptyArt` has no skills/profile kind (used `postings`). Gap links
  go to prep guides and industry guide pages, not `/recursos` items (resources are not per skill).
  The home demo (`marketing/demos.tsx`) still shows the old "coincide:" wording (not mine).
