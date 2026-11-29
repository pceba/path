# I2 Shell integration: handover

Branch `claude/w5b-i2-shell-dbdfbb`, spec `e2e/shell.spec.ts`. No new dependency.

- **Root layout**: `viewportFit: "cover"`, `themeColor` `#eceef1` / `#0b0d10` by media, `appleWebApp` (title `path`, status bar `default`: opaque, no top inset needed). `body` pads left/right safe areas.
- **Toast and undo bar** sit at `space-4 + --bottom-inset + --sticky-h`; `StickyActions` (now `ui/StickyActions.tsx`) publishes `--sticky-h`. While a text field has focus the toast hops to the top (`data-typing`).
- **Sticky action**: `PageActionSlot` in the page + `usePageAction("primary", …)` in the client component that owns the state. `/candidaturas` «Añadir candidatura» (once there are rows), `/practica` «Enviar»/«Detener» (session running). < 768 px only; the in-page button hides on phones.
- **BottomBar** stays hidden when focus goes from a field to the sticky action (else the action jumps up and the tap misses) and returns 250 ms after typing ends.
- **SourcesDisclosure** = shared `Sheet` (`placement="side"`, `inlineWithoutScript`); side panel now from 600 px (was 640).

| `--z-*`                    | Layer                    | `--z-*`                 | Layer                        |
| -------------------------- | ------------------------ | ----------------------- | ---------------------------- |
| below -1, base 0, raised 1 | art, default, card links | header 40               | sticky header                |
| dropdown 10                | header menu, tooltip     | overlay 50 / palette 80 | spare (palette is top layer) |
| bar 15 (new)               | phone bottom bar         | dialog 60 / toast 70    | reading progress / toasts    |
| sticky 20                  | sticky action, undo bar  | skip 90 (new)           | skip link                    |

Native `<dialog>` modals (Sheet, Dialog, palette, sources) are in the top layer, above all of these: a toast raised under an open modal is hidden (none are today).

Outside owned: `TrackerView.tsx` (hook + `.addInline` wrapper; may conflict with I1), `tracker.module.css`, `ChatPanel.tsx`, `practice.module.css`, `ui/index.ts`.
Undone: safe areas, iOS bar and on-screen keyboard need a real device; `ThemeToggle` does not update `theme-color` (the media query follows the OS only).
