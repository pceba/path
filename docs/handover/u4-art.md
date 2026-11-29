# U4 Illustration and icon system (wave 5)

Branch `claude/ws5-u4-art-0eea44`. Gallery: `/dev/art` (noindex, also in the prod build). Tests: `src/components/art/art.test.tsx`, `e2e/art.spec.ts`.

- **Covers**: `src/components/art/cover.ts` returns plain shape data per industry (`coverShapes(slug, size)`), seeded by a hash of the slug, sizes `hero|card|thumb` (detail levels 1-3, bolder strokes on thumb). Each cover is the Path step ending in a lit dot over a grid. Renderers are palette-agnostic (`CoverSvg.tsx`): web palette = CSS classes in `marketing/cover-art.module.css` (tokens only), OG palette = literals (`art/palettes.ts`, dark-theme token values).
- **`CoverArt`** keeps its API and gains `size` (default `hero`). **Icons**: `src/components/icons/` (`Icon`, 19 names: 7 tools + success, warning, info, empty, search, filter, external, bookmark, drag, close, menu, theme). 24 px grid, 1.5 stroke, round, `currentColor`, `aria-hidden` unless `title` (then `role="img"` + `<title>`). `ToolIcon` is a thin wrapper (stroke 1.7 -> 1.5, a tiny visual change).
- **Empty states**: `EmptyArt kind="postings|tracker|saved|dates"` (160x96, ink `currentColor`, accent and rules from tokens). Wired in `PostingsBrowser`, `TrackerView`, `CalendarView`, `PrepLibrary`/`ResourceLibrary` (saved, only when the filter is "solo guardados").
- **OG**: `OgCard` takes `art={{industry}|{tool}}`; new `industrias/[slug]/opengraph-image.tsx` (covers its sections too); the six tool OG images pass their icon. Home OG unchanged.
- Gotchas: Satori only accepts intrinsic elements inside `<svg>` (so `renderShapes` / `iconGlyph` are functions, not components) and breaks on `undefined` style values (`maxWidth: undefined` crashed the build).

- **Outside owned files**: `ui/EmptyState.tsx` gets an optional `illustration` prop, rendered above the title outside the `.icon` circle (the slot CSS forces 1.5 rem in a 3 rem circle, too small). Call sites pass `illustration=` (one prop + one import each).
- **Requests**: no new tokens (two `color-mix()` soft tones in `cover-art.module.css` could become tokens). `IndustryCard.tsx` should pass `size="card"` (default is `hero`, full detail).
- **Undone**: home OG has no art; OG is dark only (dark token literals, cobalt `#7d93e8`); other hand-drawn SVGs (bento mockups, library `TypeIcon`, header chevrons) not moved to `Icon`.
