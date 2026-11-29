# U6 Mobile-first pass (specs `e2e/mobile.spec.ts`, `ui/mobile.test.tsx`)

- **BottomBar** (`ui/BottomBar.tsx`, in `Shell`, < 768 px): Inicio, Industrias, Herramientas (Sheet), Candidaturas, Buscar (window event `path:open-palette`, handled in `Header`). Hides on scroll down, returns on scroll up and while a field loses focus; a keyboard user focusing it brings it back. Sets `<html data-bottom-bar>`. z-index sits below `--z-sticky` so page-level fixed notices win; its icons use `iconGlyph` (no `data-icon`, `art.spec` counts those).
- **Layout vars** (`globals.css`): `--bottom-bar-h`, `--bottom-inset` (bar + safe area; safe area only while hidden). Not tokens.
- **StickyActions** (`Shell.tsx`, exported from `@/components/ui`): sticks above the bar. No page uses it yet.
- **Sheet** (`Sheet.tsx` + `sheet.module.css`, ex `dialog.module.css`) is the one surface; `Dialog` wraps it, same API. Under 600 px every placement but `top` (palette) is a bottom sheet with slide in/out, off under reduced motion. No drag, close button always.
- **FilterBar**: under 40 rem the groups sit in a «Filtros» sheet («Ver resultados» closes). `aria-controls` dropped (one assertion in `primitives.test.tsx` updated).
- **44 px**: palette options, breadcrumbs, related, section nav, footer links, announcement. Asserted at 375 on 13 routes.
- **Manifest**: `id`, `scope`, `display_override`, `categories`, shortcuts; existing maskable SVG; no service worker.

Outside owned: `ui/footer.module.css`, `ui/announcement.module.css`, `ui/index.ts` (+`StickyActions`), `ui/primitives.test.tsx`, `e2e/helpers.ts` (+`closeFilters`: the sheet is modal), `e2e/calendario.spec.ts` (one call).

Requests:

- Layout owner: `viewportFit: "cover"`, light/dark `themeColor` pair, `appleWebApp` metadata (`manifest.ts` cannot export metadata; `plumbing.spec` pins manifest `theme_color`).
- U3 Toast: `inset-block-end: calc(var(--space-4) + var(--bottom-inset))`.
- U7: tracker `.undoRegion` is fixed at `--space-4` from the bottom and overlaps the bar for 8 s; use `var(--bottom-inset)`.
- U5/U7: sub-44 px text links are allow-listed in `OWNED_ELSEWHERE` (`mobile.spec.ts`): home captions, card «Fuente»/«Ver la guía», calendar «Web oficial»/URLs. Use `StickyActions` for tracker add and practice send.

Not done: no page renders `StickyActions` (unit test only); safe-area insets and iOS bar behaviour need a real device.
