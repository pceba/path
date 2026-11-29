# I2 Shell integration: handover

Branch `claude/w5b-i2-shell-dbdfbb`. Spec `e2e/shell.spec.ts`. No new dependency.

- **Root layout**: `viewportFit: "cover"`, `themeColor` light `#eceef1` / dark `#0b0d10`, `appleWebApp` (title `path`, status bar `default`: opaque, so no top inset). `body` pads `env(safe-area-inset-left/right)`.
- **`--bottom-inset`** already existed (`globals.css`); toasts and the tracker undo bar now sit at `space-4 + --bottom-inset + --sticky-h`. `StickyActions` (now `ui/StickyActions.tsx`, client) publishes its height as `--sticky-h` on `<html>`.
- **Toast** moves to the top edge while a text field has focus (`data-typing`), so it never covers input or keyboard.
- **Sticky action**: `PageActionSlot` (`ui/PageAction.tsx`) in the page + `usePageAction("primary", …)` in the client component that owns the state. `/candidaturas`: «Añadir candidatura» (rows exist); `/practica`: «Enviar»/«Detener» (session running). `phoneOnly`: < 768 px only; the in-page button hides on phones, desktop unchanged.
- **SourcesDisclosure** is the shared `Sheet` (`placement="side"`: right panel ≥ 600 px, bottom sheet below; `inlineWithoutScript`). Side breakpoint moved 640 → 600 px to match Sheet.

| `--z-*`               | Value      | Layer                                               |
| --------------------- | ---------- | --------------------------------------------------- |
| below / base / raised | -1 / 0 / 1 | art behind content / default / card links, timeline |
| dropdown              | 10         | header menu, tooltip                                |
| bar                   | 15         | phone bottom bar (new)                              |
| sticky                | 20         | sticky action, tracker undo bar                     |
| header                | 40         | sticky header                                       |
| overlay               | 50         | spare (skip link left it)                           |
| dialog                | 60         | guide reading progress                              |
| toast                 | 70         | toasts                                              |
| palette               | 80         | spare: palette is a modal `<dialog>`                |
| skip                  | 90         | skip link (new)                                     |

Native `<dialog>.showModal()` (Sheet, Dialog, palette, sources) is in the top layer: above all of the above, so toasts raised while a modal is open are hidden behind it (none are today).

Outside owned (tiny): `TrackerView.tsx` (`usePageAction` + `.addInline` wrapper), `tracker.module.css` (undo offset, `.addInline`), `ChatPanel.tsx` (`usePageAction`), `practice.module.css` (hide in-page send on phones), `ui/index.ts` exports. Possible merge conflict with I1 in `TrackerView.tsx`.

Undone: safe-area insets, iOS bar and on-screen-keyboard behaviour need a real device. Theme toggle does not update `theme-color` (media query follows the OS only; request for the owner of `ThemeToggle`/`theme-script.ts`).
