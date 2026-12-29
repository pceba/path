# src/components/art

Illustrations drawn in code: flat shapes, tokens only, no people and no logos. All decorative
(`aria-hidden`), because the title next to them carries the meaning.

- `Scene.tsx`: one scene per tool or section, for `PageHeader`'s `aside`. To add one, append its name
  to `SCENE_KINDS`, draw it on the 384 x 224 frame with `Paper`, `Bar`, `Dot` and `Tick`, and register it
  in `SCENES`.
- `SceneCards.tsx`: overview cards (scene, title, one sentence). Used by Empezar, Preparación,
  Comunidad and Ejercicios.
- `CoverSvg.tsx`, `cover.ts`: abstract covers for pages without a photo.
- `EmptyArt.tsx`: the drawing of an empty state.

Photos are not here: they live in `public/photos/`, with their licence in `docs/credits.md`.
